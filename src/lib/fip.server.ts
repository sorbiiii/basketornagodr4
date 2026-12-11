import { createClient } from "@supabase/supabase-js";

import { FIP_FALLBACK } from "@/data/fip-fallback";
import type { Database, Json } from "@/integrations/supabase/types";
import {
  ROUNDS_PER_LEG,
  isClub,
  parseMatches,
  parseStandings,
  slotId,
  type FipData,
  type FipLeg,
  type FipMatch,
  type FipSnapshot,
  type FipStanding,
} from "./fip";

const FIP_URL =
  "https://fip.it/risultati/?group=campionati-regionali&regione_codice=LO&comitato_codice=PBG&sesso=M&codice_campionato=2DM&codice_fase=1&codice_girone=85807";
const SNAPSHOT_ID = "girone-85807";

const HOUR = 60 * 60 * 1000;
/** The scheduled job refreshes every 6 hours; a visit refreshes only if that job fell behind. */
const STALE_MS = 12 * HOUR;
/** The manual button cannot hit FIP more often than this. */
const MANUAL_MIN_MS = 10 * 60 * 1000;
/** The server can wait for 6 outside requests at a time. */
const PARALLEL = 6;

type Slot = { leg: FipLeg; round: number };

const ALL_SLOTS: Slot[] = (["andata", "ritorno"] as const).flatMap((leg) =>
  Array.from({ length: ROUNDS_PER_LEG }, (_, i) => ({ leg, round: i + 1 })),
);

async function fetchSlot({ leg, round }: Slot) {
  const res = await fetch(`${FIP_URL}&codice_ar=${leg === "andata" ? 1 : 0}&giornata=${round}`, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; NinoRoncoOrnagoSite/1.0)" },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`FIP responded ${res.status} for ${slotId(leg, round)}`);
  const html = await res.text();
  const standings = parseStandings(html);
  if (standings.length === 0) throw new Error(`FIP page ${slotId(leg, round)} has no standings`);
  return {
    id: slotId(leg, round),
    standings,
    matches: parseMatches(html, leg, round).filter((m) => isClub(m.home) || isClub(m.away)),
  };
}

/** Rounds worth re-reading now: games about to be played first, then the ones read longest ago. */
function slotsToRefresh(prev: FipSnapshot, now: number): Slot[] {
  const soon = now + 14 * 24 * HOUR;
  const byId = new Map(prev.matches.map((m) => [m.id, m]));
  const rank = (s: Slot) => {
    const m = byId.get(slotId(s.leg, s.round));
    const pending = m && (m.homeScore === null || m.awayScore === null);
    const near = pending && m.date !== null && new Date(m.date).getTime() <= soon;
    return near ? 0 : 1;
  };
  const age = (s: Slot) => new Date(prev.rounds[slotId(s.leg, s.round)] ?? 0).getTime();
  return [...ALL_SLOTS].sort((a, b) => rank(a) - rank(b) || age(a) - age(b)).slice(0, PARALLEL);
}

/** Reads FIP and merges the result into the previous copy. Throws when FIP gives nothing usable. */
export async function fetchFromFip(prev: FipSnapshot | null, mode: "full" | "partial") {
  const now = new Date();
  const slots = prev && mode === "partial" ? slotsToRefresh(prev, now.getTime()) : ALL_SLOTS;

  const matches = new Map<string, FipMatch>((prev?.matches ?? []).map((m) => [m.id, m]));
  const rounds = { ...(prev?.rounds ?? {}) };
  let standings: FipStanding[] | null = null;
  let read = 0;

  for (let i = 0; i < slots.length; i += PARALLEL) {
    const settled = await Promise.allSettled(slots.slice(i, i + PARALLEL).map(fetchSlot));
    for (const r of settled) {
      if (r.status === "rejected") {
        console.error("FIP round not read:", r.reason);
        continue;
      }
      read += 1;
      standings = r.value.standings;
      rounds[r.value.id] = now.toISOString();
      matches.delete(r.value.id);
      const match = r.value.matches[0];
      if (match) matches.set(match.id, match);
    }
  }

  if (read === 0 || !standings) throw new Error("FIP could not be read");
  if (matches.size === 0) throw new Error("FIP pages list no match for the club");

  const snapshot: FipSnapshot = {
    fetchedAt: now.toISOString(),
    rounds,
    standings,
    matches: [...matches.values()],
  };
  return snapshot;
}

function isSnapshot(value: unknown): value is FipSnapshot {
  const v = value as Partial<FipSnapshot> | null;
  return (
    !!v && typeof v.fetchedAt === "string" && Array.isArray(v.matches) && Array.isArray(v.standings) && !!v.rounds
  );
}

/** The copy saved in the database, readable by anyone. */
export async function readSaved(): Promise<FipSnapshot | null> {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  const url = process.env["SUPABASE_URL"];
  if (!key || !url) return null;
  const supabase = createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    // Opaque sb_ keys are not JWTs: send only apikey, not the default Authorization bearer.
    global: {
      fetch: (input, init) => {
        const h = new Headers(init?.headers);
        if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
        h.set("apikey", key);
        return fetch(input, { ...init, headers: h });
      },
    },
  });
  const { data, error } = await supabase.from("fip_snapshot").select("data").eq("id", SNAPSHOT_ID).maybeSingle();
  if (error) {
    console.error("Saved FIP data not read:", error.message);
    return null;
  }
  return isSnapshot(data?.data) ? data.data : null;
}

async function save(snapshot: FipSnapshot) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await supabaseAdmin
    .from("fip_snapshot")
    .upsert({ id: SNAPSHOT_ID, data: snapshot as unknown as NonNullable<Json>, fetched_at: snapshot.fetchedAt });
  if (error) throw new Error(`FIP data not saved: ${error.message}`);
}

/** Reads FIP, saves the new copy and returns it. */
export async function refreshFip(prev: FipSnapshot | null, mode: "full" | "partial") {
  const snapshot = await fetchFromFip(prev, mode);
  await save(snapshot);
  return snapshot;
}

const ageMs = (s: FipSnapshot) => Date.now() - new Date(s.fetchedAt).getTime();

const serve = (snapshot: FipSnapshot, source: FipData["source"]): FipData => ({
  ...snapshot,
  servedAt: new Date().toISOString(),
  source,
});

const withTimeout = <T,>(work: Promise<T>, ms: number) =>
  Promise.race([
    work,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("FIP refresh timed out")), ms)),
  ]);

/** What pages show: the saved copy, refreshed here only when it is missing or too old. Never throws. */
export async function loadFipData(): Promise<FipData> {
  let saved: FipSnapshot | null = null;
  try {
    saved = await readSaved();
    if (!saved || ageMs(saved) > STALE_MS) {
      saved = await withTimeout(refreshFip(saved, saved ? "partial" : "full"), 7000);
    }
  } catch (error) {
    console.error("FIP data not refreshed:", error);
  }
  return saved ? serve(saved, "saved") : serve(FIP_FALLBACK, "fallback");
}

/** The "Aggiorna dati FIP" button: a full re-read, at most once every ten minutes. */
export async function forceRefreshFip(): Promise<{ status: "updated" | "recent" | "failed"; data: FipData }> {
  const saved = await readSaved().catch(() => null);
  if (saved && ageMs(saved) < MANUAL_MIN_MS) return { status: "recent", data: serve(saved, "saved") };
  try {
    return { status: "updated", data: serve(await refreshFip(saved, "full"), "saved") };
  } catch (error) {
    console.error("Manual FIP refresh failed:", error);
    return { status: "failed", data: saved ? serve(saved, "saved") : serve(FIP_FALLBACK, "fallback") };
  }
}
