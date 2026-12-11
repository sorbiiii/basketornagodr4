// Official FIP data for the Prima Squadra: types, HTML parsing and the rules
// that pick the next match, upcoming games and results. Safe to import anywhere.

export type FipLeg = "andata" | "ritorno";

export type FipMatch = {
  /** Round slot, e.g. "a7" (andata, giornata 7) or "r3". */
  id: string;
  leg: FipLeg;
  round: number;
  /** ISO date with the Europe/Rome offset, or null when FIP has not set it. */
  date: string | null;
  home: string;
  away: string;
  homeScore: number | null;
  awayScore: number | null;
  venue: string;
};

export type FipStanding = {
  pos: number;
  team: string;
  points: number;
  played: number;
  won: number;
  lost: number;
  pf: number;
  pa: number;
};

export type FipSnapshot = {
  fetchedAt: string;
  /** When each round slot was last read from FIP. */
  rounds: Record<string, string>;
  standings: FipStanding[];
  /** Only the club's matches. */
  matches: FipMatch[];
};

export type FipData = FipSnapshot & {
  /** Server time of this response: the "now" every page compares dates with. */
  servedAt: string;
  source: "saved" | "fallback";
};

export const ROUNDS_PER_LEG = 11;
export const slotId = (leg: FipLeg, round: number) => `${leg === "andata" ? "a" : "r"}${round}`;

/** True for the club's team, whatever sponsor name FIP puts in front. */
export const isClub = (team: string) => /ornago/i.test(team);

const MONTHS = [
  "gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno",
  "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre",
];

const ENTITIES: Record<string, string> = {
  "&amp;": "&", "&nbsp;": " ", "&quot;": '"', "&#039;": "'", "&#39;": "'", "&apos;": "'", "&deg;": "°",
};

function text(html: string) {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&[a-z#0-9]+;/gi, (e) => ENTITIES[e.toLowerCase()] ?? " ")
    .replace(/\s+/g, " ")
    .trim();
}

function all(html: string, re: RegExp) {
  return [...html.matchAll(re)].map((m) => text(m[1] ?? ""));
}

const lastSunday = (year: number, monthIndex: number) =>
  31 - new Date(Date.UTC(year, monthIndex, 31)).getUTCDay();

/** Italian local date and time to an ISO string with the right Rome offset. */
export function romeIso(year: number, month: number, day: number, hour: number, minute: number) {
  const summer =
    (month > 3 && month < 10) ||
    (month === 3 && day >= lastSunday(year, 2)) ||
    (month === 10 && day < lastSunday(year, 9));
  const p = (n: number) => String(n).padStart(2, "0");
  return `${year}-${p(month)}-${p(day)}T${p(hour)}:${p(minute)}:00${summer ? "+02:00" : "+01:00"}`;
}

function parseDate(date: string, time: string) {
  const d = /(\d{1,2})\s+([a-zà-ù]+)\s+(\d{4})/i.exec(date);
  if (!d) return null;
  const month = MONTHS.indexOf((d[2] ?? "").toLowerCase()) + 1;
  if (month === 0) return null;
  const t = /(\d{1,2})[:.](\d{2})/.exec(time);
  return romeIso(Number(d[3]), month, Number(d[1]), t ? Number(t[1]) : 0, t ? Number(t[2]) : 0);
}

const score = (s: string | undefined) => (s && /^\d+$/.test(s) ? Number(s) : null);

/** Every match listed on one FIP round page. */
export function parseMatches(html: string, leg: FipLeg, round: number): FipMatch[] {
  const end = html.indexOf("results-ranking-full");
  const area = end === -1 ? html : html.slice(0, end);
  return area
    .split(/<div class="results-matches__match">/)
    .slice(1)
    .flatMap((block) => {
      const names = all(block, /class="team__name"[^>]*>([\s\S]*?)<\/div>/g);
      const points = all(block, /class="team__points"[^>]*>([\s\S]*?)<\/div>/g);
      const home = names[0];
      const away = names[1];
      if (!home || !away) return [];
      const date = all(block, /class="date"[^>]*>([\s\S]*?)<\/div>/g)[0] ?? "";
      const time = all(block, /class="time"[^>]*>([\s\S]*?)<\/div>/g)[0] ?? "";
      const venue = /Campo di gioco\s*<\/div>\s*<div\s+class="value"[^>]*>([\s\S]*?)<\/div>/.exec(block);
      return [
        {
          id: slotId(leg, round),
          leg,
          round,
          date: parseDate(date, time),
          home,
          away,
          homeScore: score(points[0]),
          awayScore: score(points[1]),
          venue: text(venue?.[1] ?? "").replace(/\(\s+/g, "(").replace(/\s+\)/g, ")"),
        },
      ];
    });
}

/** The full standings table printed on every FIP round page. */
export function parseStandings(html: string): FipStanding[] {
  const start = html.indexOf("results-ranking-full");
  if (start === -1) return [];
  const table = html.slice(start, html.indexOf("</table>", start));
  return table.split(/<tr[\s>]/).flatMap((row) => {
    const team = all(row, /class="team__name"[^>]*>([\s\S]*?)<\/div>/g)[0];
    if (!team) return [];
    const cells = all(row, /<td[^>]*>([\s\S]*?)<\/td>/g);
    const n = (i: number) => Number(cells[i]);
    const [pos, points, played, won, lost, pf, pa] = [n(0), n(2), n(3), n(4), n(5), n(6), n(7)];
    if ([pos, points, played, won, lost, pf, pa].some((v) => !Number.isFinite(v))) return [];
    return [{ pos, team, points, played, won, lost, pf, pa }];
  });
}

// --- Rules shared by every page -------------------------------------------

/** A game still counts as "coming" until three hours after tip-off. */
const GAME_WINDOW_MS = 3 * 60 * 60 * 1000;

const time = (m: FipMatch) => (m.date ? new Date(m.date).getTime() : Number.POSITIVE_INFINITY);
const played = (m: FipMatch) => m.homeScore !== null && m.awayScore !== null;

/** Games without a final score that are not over yet, soonest first; undated ones last. */
export function upcomingMatches(matches: FipMatch[], now: string) {
  const limit = new Date(now).getTime() - GAME_WINDOW_MS;
  return matches.filter((m) => !played(m) && time(m) >= limit).sort((a, b) => time(a) - time(b));
}

/** The next game with a known date, compared with today's date. */
export function nextMatch(matches: FipMatch[], now: string) {
  return upcomingMatches(matches, now).find((m) => m.date !== null) ?? null;
}

/** Games already played (or over and waiting for the score), most recent first. */
export function pastMatches(matches: FipMatch[], now: string) {
  const limit = new Date(now).getTime() - GAME_WINDOW_MS;
  return matches.filter((m) => played(m) || time(m) < limit).sort((a, b) => time(b) - time(a));
}

/** The most recent game with a final score. */
export function lastResult(matches: FipMatch[], now: string) {
  return pastMatches(matches, now).find(played) ?? null;
}
