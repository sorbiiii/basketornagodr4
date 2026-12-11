// Partite e classifica della Prima Squadra.
//  - Calendario, risultati e classifica: dal sito FIP (src/data/fip-snapshot.json,
//    aggiornato in automatico da scripts/fetch-fip.mjs).
//  - Quintetti e punti dei giocatori: dal file Excel (src/data/matches.generated.json).
import { useEffect, useState } from "react";

import snapshot from "@/data/fip-snapshot.json";
import generated from "@/data/matches.generated.json";
import {
  isClub,
  lastResult,
  nextMatch,
  pastMatches,
  upcomingMatches,
  type FipMatch,
  type FipStanding,
} from "./fip";

export type LineupEntry = { number: number; starter: boolean; points: number | null };
export type ClubMatch = FipMatch & { lineup: LineupEntry[] };

const lineups = generated.lineups as unknown as Record<string, LineupEntry[]>;

/** Tutte le partite della stagione, nell'ordine del calendario FIP. */
export const allMatches: ClubMatch[] = (snapshot.matches as unknown as FipMatch[]).map((m) => ({
  ...m,
  lineup: lineups[m.id] ?? [],
}));

export const standings = snapshot.standings as FipStanding[];
export const fipFetchedAt = snapshot.fetchedAt;

export const findMatch = (id: string) => allMatches.find((m) => m.id === id.toLowerCase());

/** True se la partita ha un risultato finale. */
export const isPlayed = (m: FipMatch) => m.homeScore !== null && m.awayScore !== null;

/** Chi ha vinto: true/false, oppure null se non c'è ancora un risultato. */
export function clubWon(m: FipMatch) {
  if (!isPlayed(m)) return null;
  const ours = isClub(m.home) ? m.homeScore! : m.awayScore!;
  const theirs = isClub(m.home) ? m.awayScore! : m.homeScore!;
  return ours > theirs;
}

/** Cosa mostrare "adesso": prossime partite, risultati, ultima e prossima. */
export function getClubData(now: string) {
  return {
    matches: allMatches,
    upcoming: upcomingMatches(allMatches, now) as ClubMatch[],
    past: pastMatches(allMatches, now) as ClubMatch[],
    last: lastResult(allMatches, now) as ClubMatch | null,
    next: nextMatch(allMatches, now) as ClubMatch | null,
    standings,
  };
}

/** Come getClubData, ma si aggiorna da solo mentre la pagina resta aperta. */
export function useClubData() {
  const [now, setNow] = useState(() => new Date().toISOString());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date().toISOString()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  return getClubData(now);
}

/** Media punti e volte in quintetto, calcolate dal foglio Excel. */
export function playerSeasonStats(number: number) {
  let games = 0;
  let total = 0;
  let starts = 0;
  for (const entries of Object.values(lineups)) {
    const entry = entries.find((l) => l.number === number);
    if (!entry) continue;
    if (entry.starter) starts += 1;
    if (entry.points !== null) {
      games += 1;
      total += entry.points;
    }
  }
  return { games, total, starts, average: games > 0 ? total / games : null };
}
