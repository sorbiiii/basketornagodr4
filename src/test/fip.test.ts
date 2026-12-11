import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { isClub, lastResult, nextMatch, parseMatches, parseStandings, pastMatches, upcomingMatches, type FipMatch } from "@/lib/fip";

const html = readFileSync(join(__dirname, "fixtures/fip-giornata.html"), "utf8");

const match = (id: string, date: string | null, score: [number, number] | null): FipMatch => ({
  id,
  leg: "andata",
  round: 1,
  date,
  home: "STARCH NINO RONCO ORNAGO",
  away: "AVVERSARIO",
  homeScore: score?.[0] ?? null,
  awayScore: score?.[1] ?? null,
  venue: "",
});

describe("FIP page parsing", () => {
  it("reads the club's match with date, time, teams, venue and final score", () => {
    const ours = parseMatches(html, "andata", 6).filter((m) => isClub(m.home) || isClub(m.away));
    expect(ours).toEqual([
      {
        id: "a6",
        leg: "andata",
        round: 6,
        date: "2026-11-29T18:00:00+01:00",
        home: "FORZE VIVE INZAGO",
        away: "STARCH NINO RONCO ORNAGO",
        homeScore: 54,
        awayScore: 93,
        venue: "Palestra, Via Boccaccio 20065 INZAGO (MI)",
      },
    ]);
  });

  it("reads the full standings including the club's row", () => {
    const rows = parseStandings(html);
    expect(rows).toHaveLength(11);
    expect(rows[0]).toMatchObject({ pos: 1, team: "PALL. BERNAREGGIO 99" });
    const club = rows.find((r) => isClub(r.team));
    expect(club?.played).toBe((club?.won ?? 0) + (club?.lost ?? 0));
    expect(club?.points).toBe((club?.won ?? 0) * 2);
  });
});

describe("next match and results", () => {
  const matches = [
    match("a1", "2026-11-19T21:30:00+01:00", [53, 79]),
    match("a2", "2026-11-29T18:00:00+01:00", [93, 54]),
    match("a3", "2026-12-03T21:30:00+01:00", null),
    match("a4", "2026-12-10T21:30:00+01:00", null),
    match("a5", null, null),
  ];

  it("picks the first unplayed game after today's date", () => {
    expect(nextMatch(matches, "2026-11-30T12:00:00Z")?.id).toBe("a3");
    expect(nextMatch(matches, "2026-12-05T12:00:00Z")?.id).toBe("a4");
  });

  it("keeps a game as next while it is being played", () => {
    expect(nextMatch(matches, "2026-12-03T21:30:00Z")?.id).toBe("a3");
  });

  it("lists undated games last among the upcoming ones", () => {
    expect(upcomingMatches(matches, "2026-11-30T12:00:00Z").map((m) => m.id)).toEqual(["a3", "a4", "a5"]);
  });

  it("shows the most recent played game as last result", () => {
    expect(lastResult(matches, "2026-11-30T12:00:00Z")?.id).toBe("a2");
    expect(pastMatches(matches, "2026-12-05T12:00:00Z").map((m) => m.id)).toEqual(["a3", "a2", "a1"]);
  });
});
