// Legge calendario, risultati e classifica dal sito FIP e li salva in
// src/data/fip-snapshot.json. Nessuna dipendenza esterna.
//  - Viene eseguito prima di ogni build (Cloudflare) e ogni 30 minuti da GitHub Actions.
//  - Il file viene riscritto SOLO se i dati sono cambiati (così non partono build inutili).
//  - Se FIP non risponde, resta l'ultima copia salvata: il sito non si rompe.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = resolve(root, "src/data/fip-snapshot.json");

// Girone DR4 (Pallacanestro Nino Ronco Ornago). Si può sovrascrivere con la variabile FIP_URL.
const FIP_URL =
  process.env.FIP_URL ??
  "https://fip.it/risultati/?group=campionati-regionali&regione_codice=LO&comitato_codice=PBG&sesso=M&codice_campionato=2DM&codice_fase=1&codice_girone=85807";

let fip;
try {
  // Richiede Node 22.18+ (Cloudflare e GitHub Actions usano Node 24).
  fip = await import("../src/lib/fip.ts");
} catch (error) {
  console.warn(`[fetch-fip] Salto l'aggiornamento FIP: questa versione di Node non legge i file .ts (${error.message}).`);
  process.exit(0);
}
const { ROUNDS_PER_LEG, isClub, parseMatches, parseStandings, slotId } = fip;

const slots = ["andata", "ritorno"].flatMap((leg) =>
  Array.from({ length: ROUNDS_PER_LEG }, (_, i) => ({ leg, round: i + 1 })),
);

async function fetchSlot({ leg, round }) {
  const url = `${FIP_URL}&codice_ar=${leg === "andata" ? 1 : 0}&giornata=${round}`;
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { "User-Agent": "Mozilla/5.0 (compatible; NinoRoncoOrnagoSite/1.0)" },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`risposta ${res.status}`);
      const html = await res.text();
      const standings = parseStandings(html);
      if (standings.length === 0) throw new Error("pagina senza classifica");
      return {
        id: slotId(leg, round),
        standings,
        matches: parseMatches(html, leg, round).filter((m) => isClub(m.home) || isClub(m.away)),
      };
    } catch (error) {
      lastError = error;
      await new Promise((r) => setTimeout(r, 1000 * attempt));
    }
  }
  throw new Error(`${slotId(leg, round)}: ${lastError?.message}`);
}

const previous = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : null;
const matches = new Map((previous?.matches ?? []).map((m) => [m.id, m]));
let standings = previous?.standings ?? [];
let read = 0;
const failed = [];

const PARALLEL = 4;
for (let i = 0; i < slots.length; i += PARALLEL) {
  const settled = await Promise.allSettled(slots.slice(i, i + PARALLEL).map(fetchSlot));
  for (const r of settled) {
    if (r.status === "rejected") {
      failed.push(r.reason.message);
      continue;
    }
    read += 1;
    standings = r.value.standings;
    matches.delete(r.value.id); // se oggi la squadra riposa, la partita sparisce
    if (r.value.matches[0]) matches.set(r.value.id, r.value.matches[0]);
  }
}

if (failed.length) console.warn(`[fetch-fip] Giornate non lette (resta la copia precedente): ${failed.join("; ")}`);
if (read === 0) {
  console.warn("[fetch-fip] FIP non raggiungibile: uso l'ultima copia salvata.");
  process.exit(0);
}

const order = (m) => (m.leg === "andata" ? 0 : 100) + m.round;
const next = {
  standings,
  matches: [...matches.values()].sort((a, b) => order(a) - order(b)),
};

const same =
  previous && JSON.stringify({ standings: previous.standings, matches: previous.matches }) === JSON.stringify(next);
if (same) {
  console.log(`[fetch-fip] Nessuna novità (${read} giornate lette, ${next.matches.length} partite).`);
} else {
  writeFileSync(OUT, `${JSON.stringify({ fetchedAt: new Date().toISOString(), ...next }, null, 2)}\n`);
  console.log(`[fetch-fip] Aggiornato: ${next.matches.length} partite, ${next.standings.length} squadre in classifica.`);
}
