import { Link } from "@tanstack/react-router";
import { ArrowRight, CalendarDays, Clock, MapPin } from "lucide-react";

import { formatMatchDate, formatTime } from "@/data/format";
import { useClubData } from "@/lib/club-matches";
import { isClub } from "@/lib/fip";
import { Countdown } from "./Countdown";

export function MatchCenter() {
  const { last, next } = useClubData();
  const opponent = next ? (isClub(next.home) ? next.away : next.home) : "";

  return (
    <section aria-label="Match center" className="relative z-10 border-y border-border bg-card">
      <div className="mx-auto grid w-full max-w-7xl lg:grid-cols-[2fr_3fr]">
        <div className="border-b border-border px-4 py-6 sm:px-6 lg:border-r lg:border-b-0 lg:px-8">
          <p className="mb-4 font-display text-xs font-medium uppercase tracking-[0.3em] text-primary">
            Ultimo risultato{last?.date ? ` · ${formatMatchDate(last.date)}` : ""}
          </p>
          {last ? (
            <>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 font-display uppercase">
                <span
                  className={`truncate text-lg font-semibold ${isClub(last.home) ? "" : "text-muted-foreground"}`}
                >
                  {last.home}
                </span>
                <span className="text-4xl font-bold tabular-nums text-primary">
                  {last.homeScore}
                </span>
                <span
                  className={`truncate text-lg font-semibold ${isClub(last.away) ? "" : "text-muted-foreground"}`}
                >
                  {last.away}
                </span>
                <span className="text-4xl font-bold tabular-nums text-muted-foreground">
                  {last.awayScore}
                </span>
              </div>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2">
                <Link
                  to="/partita/$matchId"
                  params={{ matchId: last.id }}
                  className="group inline-flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-widest transition hover:text-primary"
                >
                  Quintetto e punti
                  <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/risultati"
                  className="group inline-flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-widest text-muted-foreground transition hover:text-primary"
                >
                  Tutti i risultati
                  <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-1" />
                </Link>
              </div>
            </>
          ) : (
            <p className="text-muted-foreground">Nessuna partita giocata per ora.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-6 px-4 py-6 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <p className="mb-3 font-display text-xs font-medium uppercase tracking-[0.3em] text-primary">
              Prossima partita
            </p>
            {next ? (
              <>
                <p className="font-display text-2xl font-bold uppercase sm:text-3xl">
                  <span className="text-muted-foreground">{isClub(next.home) ? "vs" : "@"}</span>{" "}
                  {opponent}
                </p>
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                  <li className="flex items-center gap-1.5">
                    <CalendarDays className="size-4 text-primary" />
                    {next.date ? formatMatchDate(next.date) : "Data da definire"}
                  </li>
                  {next.date && (
                    <li className="flex items-center gap-1.5">
                      <Clock className="size-4 text-primary" />
                      {formatTime(next.date)}
                    </li>
                  )}
                  {next.venue && (
                    <li className="flex items-center gap-1.5">
                      <MapPin className="size-4 text-primary" />
                      {next.venue}
                    </li>
                  )}
                </ul>
              </>
            ) : (
              <p className="text-muted-foreground">Nessuna partita in programma.</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-5">
            {next?.date && <Countdown target={next.date} />}
            {next ? (
              <Link
                to="/partita/$matchId"
                params={{ matchId: next.id }}
                aria-label="Vai alla prossima partita"
                className="grid size-12 place-items-center bg-primary text-primary-foreground transition hover:bg-primary-deep"
              >
                <ArrowRight className="size-5" />
              </Link>
            ) : (
              <Link
                to="/calendario"
                aria-label="Vai al calendario"
                className="grid size-12 place-items-center bg-primary text-primary-foreground transition hover:bg-primary-deep"
              >
                <ArrowRight className="size-5" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
