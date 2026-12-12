import { Link } from "@tanstack/react-router";
import { ArrowRight, ChevronRight } from "lucide-react";
import { useState } from "react";

import { CLUB, TEAMS, type TeamKey } from "@/data/club";
import { formatMatchDate, formatTime } from "@/data/format";
import { clubWon, isPlayed, standings, useClubData } from "@/lib/club-matches";
import { isClub } from "@/lib/fip";
import { cn } from "@/lib/utils";

const isUs = isClub;

/** Sits on a white (paper) section. */
export function StandingsTable({ full = false }: { full?: boolean }) {
  const th = "px-2 py-3 text-right font-medium";
  const td = "px-2 py-3 text-right tabular-nums";
  return (
    <div className="overflow-x-auto border border-paper-border">
      <table className="w-full min-w-[340px] text-sm">
        <caption className="sr-only">Classifica campionato {CLUB.league}</caption>
        <thead className="bg-paper-foreground text-xs uppercase tracking-wider text-paper">
          <tr>
            <th scope="col" className="w-10 px-3 py-3 text-left font-medium">
              #
            </th>
            <th scope="col" className="px-2 py-3 text-left font-medium">
              Squadra
            </th>
            <th scope="col" className={th}>
              G
            </th>
            <th scope="col" className={th}>
              V
            </th>
            <th scope="col" className={th}>
              P
            </th>
            {full && (
              <th scope="col" className={cn(th, "hidden sm:table-cell")}>
                PF
              </th>
            )}
            {full && (
              <th scope="col" className={cn(th, "hidden sm:table-cell")}>
                PS
              </th>
            )}
            <th scope="col" className={cn(th, "pr-4")}>
              Pt
            </th>
          </tr>
        </thead>
        <tbody>
          {standings.map((row, i) => {
            const us = isUs(row.team);
            return (
              <tr
                key={row.team}
                data-club={us ? "true" : undefined}
                className={cn(
                  "border-t border-paper-border",
                  us ? "bg-primary font-semibold text-primary-foreground" : "text-paper-foreground",
                )}
              >
                <td className="px-3 py-3 font-display text-lg font-bold tabular-nums">
                  {row.pos ?? i + 1}
                </td>
                <th
                  scope="row"
                  className="px-2 py-3 text-left font-display text-base font-semibold uppercase tracking-wide"
                >
                  {row.team}
                </th>
                <td className={td}>{row.played}</td>
                <td className={td}>{row.won}</td>
                <td className={td}>{row.lost}</td>
                {full && <td className={cn(td, "hidden sm:table-cell")}>{row.pf}</td>}
                {full && <td className={cn(td, "hidden sm:table-cell")}>{row.pa}</td>}
                <td className={cn(td, "pr-4 font-display text-lg font-bold")}>{row.points}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** Upcoming fixtures with team tabs. `tone` picks colours for a white or dark section. */
/** `limit`: mostra solo le prime N partite e, se ce ne sono altre, il link al calendario completo. */
export function FixturesTabs({
  tone = "paper",
  limit,
}: {
  tone?: "paper" | "dark";
  limit?: number;
}) {
  const [team, setTeam] = useState<TeamKey>("prima");
  const { upcoming: allUpcoming } = useClubData();
  const upcoming = limit ? allUpcoming.slice(0, limit) : allUpcoming;
  const hasMore = limit !== undefined && allUpcoming.length > limit;
  const paper = tone === "paper";

  return (
    <div>
      <div role="tablist" aria-label="Scegli la squadra" className="mb-4 flex flex-wrap gap-2">
        {TEAMS.map((t) => {
          const active = t.key === team;
          return (
            <button
              key={t.key}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => setTeam(t.key)}
              className={cn(
                "px-4 py-2 font-display text-sm font-medium uppercase tracking-wider transition",
                active
                  ? "bg-primary text-primary-foreground"
                  : paper
                    ? "bg-paper-foreground/8 text-paper-foreground hover:bg-paper-foreground/15"
                    : "bg-card text-foreground/80 hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          );
        })}
      </div>
      <ul role="tabpanel" className="space-y-2">
        {team === "prima" && upcoming.length === 0 && (
          <li className={cn("p-4 text-sm", paper ? "text-paper-muted" : "text-muted-foreground")}>
            Nessuna partita in programma.
          </li>
        )}
        {upcoming.map((f) => {
          const home = isUs(f.home);
          const opponent = home ? f.away : f.home;
          return (
            <li key={f.id}>
              <Link
                to="/partita/$matchId"
                params={{ matchId: f.id }}
                className={cn(
                  "grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 border-l-4 p-4 transition hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-ring",
                  home
                    ? "border-primary"
                    : paper
                      ? "border-paper-foreground/25"
                      : "border-foreground/25",
                  paper ? "bg-paper-foreground/5" : "bg-card",
                )}
              >
                <div className="w-20 font-display leading-tight uppercase">
                  {f.date ? (
                    <>
                      <div className="text-sm font-semibold">{formatMatchDate(f.date)}</div>
                      <div className="text-xl font-bold text-primary">{formatTime(f.date)}</div>
                    </>
                  ) : (
                    <div className="text-sm font-semibold text-primary">Data da definire</div>
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-semibold uppercase">
                    <span className={paper ? "text-paper-muted" : "text-muted-foreground"}>
                      {home ? "vs" : "@"}
                    </span>{" "}
                    {opponent}
                  </p>
                  <p
                    className={cn(
                      "truncate text-xs",
                      paper ? "text-paper-muted" : "text-muted-foreground",
                    )}
                  >
                    {f.venue}
                  </p>
                </div>
                <span
                  className={cn(
                    "px-2 py-1 text-[10px] font-semibold uppercase tracking-widest",
                    home
                      ? "bg-primary text-primary-foreground"
                      : paper
                        ? "bg-paper-foreground text-paper"
                        : "bg-foreground text-background",
                  )}
                >
                  {home ? "Casa" : "Trasferta"}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      {hasMore && (
        <Link
          to="/calendario"
          className={cn(
            "group mt-5 inline-flex items-center gap-2 font-display text-sm font-medium uppercase tracking-widest transition hover:text-primary",
            paper ? "text-paper-foreground" : "text-foreground",
          )}
        >
          Vedi il calendario completo
          <ArrowRight
            className="size-4 text-primary transition-transform group-hover:translate-x-1"
            aria-hidden
          />
        </Link>
      )}
    </div>
  );
}

export function ResultsList({ tone = "dark" }: { tone?: "paper" | "dark" }) {
  const { past } = useClubData();
  const paper = tone === "paper";
  if (past.length === 0) {
    return (
      <p className={cn("text-sm", paper ? "text-paper-muted" : "text-muted-foreground")}>
        Nessuna partita giocata per ora.
      </p>
    );
  }
  return (
    <ul className="space-y-2">
      {past.map((r) => {
        const won = clubWon(r);
        return (
          <li key={r.id}>
            <Link
              to="/partita/$matchId"
              params={{ matchId: r.id }}
              className={cn(
                "group grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-4 p-4 transition hover:translate-x-1 focus-visible:outline-2 focus-visible:outline-ring",
                paper ? "bg-paper-foreground/5 hover:bg-paper-foreground/10" : "bg-card hover:bg-card/70",
              )}
            >
              <span
                className={cn(
                  "grid size-9 place-items-center font-display text-lg font-bold",
                  won
                    ? "bg-primary text-primary-foreground"
                    : paper
                      ? "bg-paper-foreground/15 text-paper-muted"
                      : "bg-muted text-muted-foreground",
                )}
                aria-label={won === null ? "Risultato in arrivo" : won ? "Vittoria" : "Sconfitta"}
              >
                {won === null ? "?" : won ? "V" : "P"}
              </span>
              <div className="min-w-0">
                <p
                  className={cn(
                    "truncate font-display text-lg font-semibold uppercase",
                    paper && "text-paper-foreground",
                  )}
                >
                  {r.home}{" "}
                  <span className={paper ? "text-paper-muted" : "text-muted-foreground"}>-</span>{" "}
                  {r.away}
                </p>
                <p className={cn("text-xs", paper ? "text-paper-muted" : "text-muted-foreground")}>
                  {r.date ? formatMatchDate(r.date) : "Data da definire"}
                </p>
              </div>
              <span
                className={cn(
                  "font-display text-2xl font-bold tabular-nums",
                  paper && "text-paper-foreground",
                )}
              >
                {isPlayed(r) ? `${r.homeScore} - ${r.awayScore}` : "in arrivo"}
              </span>
              <ChevronRight
                className={cn(
                  "size-5 transition group-hover:translate-x-0.5 group-hover:text-primary",
                  paper ? "text-paper-muted" : "text-muted-foreground",
                )}
                aria-hidden
              />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
