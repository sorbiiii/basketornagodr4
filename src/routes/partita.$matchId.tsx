import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, MapPin } from "lucide-react";
import { useState } from "react";

import { PlayerCard, PlayerDialog } from "@/components/site/Roster";
import { SectionHeading } from "@/components/site/SectionHeading";
import { container, ghostClass, seo } from "@/components/site/styles";
import { CLUB, players, type Player } from "@/data/club";
import { formatMatchDate, formatTime } from "@/data/format";
import { clubWon, findMatch, isPlayed } from "@/lib/club-matches";
import { isClub } from "@/lib/fip";

function Missing() {
  return (
    <div className={`${container} py-24 text-center`}>
      <h1 className="text-5xl font-bold">Partita non trovata</h1>
      <p className="mt-4 text-muted-foreground">
        Questa partita non esiste o non è più disponibile.
      </p>
      <Link to="/risultati" className={`${ghostClass} mt-8`}>
        Tutti i risultati
      </Link>
    </div>
  );
}

export const Route = createFileRoute("/partita/$matchId")({
  loader: ({ params }) => {
    const match = findMatch(params.matchId);
    if (!match) throw notFound();
    return match;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? seo(
          `${loaderData.home} - ${loaderData.away}${isPlayed(loaderData) ? ` ${loaderData.homeScore}-${loaderData.awayScore}` : ""}`,
          `Risultato, quintetto base e punti dei giocatori di ${loaderData.home} - ${loaderData.away}.`,
        )
      : [...seo("Partita", "Risultato della partita."), { name: "robots", content: "noindex" }],
  }),
  component: MatchPage,
  notFoundComponent: Missing,
  errorComponent: Missing,
});

function MatchPage() {
  const match = Route.useLoaderData();
  const [selected, setSelected] = useState<Player | null>(null);

  const won = clubWon(match);
  const played = isPlayed(match);

  const entries = match.lineup.flatMap((l) => {
    const player = players.find((p) => p.number === l.number);
    return player ? [{ ...l, player }] : [];
  });
  const starters = entries.filter((e) => e.starter);
  // Tabellino completo: tutti i convocati (quintetto compreso). Prima chi ha segnato di più,
  // poi chi è entrato senza segnare, infine chi non è entrato.
  const tabellino = [...entries].sort(
    (a, b) => (b.points ?? -1) - (a.points ?? -1) || a.player.number - b.player.number,
  );

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-border bg-card">
        <div className="speed-lines absolute inset-0 -z-10 opacity-60" aria-hidden />
        <div
          className="absolute inset-y-0 left-0 -z-10 w-2/3 bg-linear-to-r from-background to-transparent"
          aria-hidden
        />
        <div className={`${container} py-10 md:py-16`}>
          <Link
            to={played ? "/risultati" : "/calendario"}
            className="mb-8 inline-flex items-center gap-2 font-display text-sm font-medium uppercase tracking-widest text-muted-foreground transition hover:text-primary"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {played ? "Tutti i risultati" : "Calendario"}
          </Link>
          <p className="mb-4 flex flex-wrap items-center gap-3 font-display text-sm font-medium uppercase tracking-[0.3em] text-primary">
            <span className="h-0.5 w-10 bg-primary" aria-hidden />
            {CLUB.league} · {match.round}ª {match.leg === "andata" ? "andata" : "ritorno"}
            {match.date
              ? ` · ${formatMatchDate(match.date)} · ${formatTime(match.date)}`
              : " · data da definire"}
            {won !== null && (
              <span
                className={`px-2.5 py-0.5 tracking-widest ${won ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
              >
                {won ? "Vittoria" : "Sconfitta"}
              </span>
            )}
          </p>
          <h1 className="sr-only">
            {match.home} - {match.away}
            {played ? ` ${match.homeScore}-${match.awayScore}` : " TBD"}
          </h1>
          <div
            aria-hidden
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 font-display uppercase"
          >
            <span
              className={`text-3xl font-bold sm:text-5xl ${isClub(match.home) ? "" : "text-muted-foreground"}`}
            >
              {match.home}
            </span>
            <span className="text-5xl font-bold tabular-nums text-primary sm:text-7xl">
              {played ? match.homeScore : "TBD"}
            </span>
            <span
              className={`text-3xl font-bold sm:text-5xl ${isClub(match.away) ? "" : "text-muted-foreground"}`}
            >
              {match.away}
            </span>
            <span className="text-5xl font-bold tabular-nums text-muted-foreground sm:text-7xl">
              {played ? match.awayScore : "TBD"}
            </span>
          </div>
          {match.venue && (
            <p className="mt-6 text-sm text-muted-foreground">
              {/* Indirizzo cliccabile: apre il campo di gioco su Google Maps. */}
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(match.venue)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Apri ${match.venue} su Google Maps`}
                className="group inline-flex items-start gap-2 underline decoration-muted-foreground/40 underline-offset-4 transition hover:text-primary hover:decoration-primary focus-visible:outline-2 focus-visible:outline-ring"
              >
                <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
                <span>{match.venue}</span>
              </a>
            </p>
          )}
        </div>
      </section>

      {entries.length === 0 ? (
        <section className="py-16 md:py-24">
          <div className={`${container} text-center`}>
            <p className="font-display text-2xl font-semibold uppercase">
              {played ? "Quintetto e punti non ancora disponibili" : "Partita non ancora giocata"}
            </p>
            <p className="mt-3 text-muted-foreground">
              {played
                ? "I dettagli di questa partita verranno aggiunti a breve."
                : "Dopo la partita qui compariranno quintetto base e punti dei giocatori."}
            </p>
          </div>
        </section>
      ) : (
        <>
          {starters.length > 0 && (
            <section aria-labelledby="starting-five" className="py-12 md:py-16">
              <div className={container}>
                <SectionHeading eyebrow="In campo dall'inizio" title="Quintetto base" />
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-5">
                  {starters.map((e) => (
                    <PlayerCard
                      key={e.number}
                      player={e.player}
                      onOpen={() => setSelected(e.player)}
                      {...(e.points !== null ? { badge: `${e.points} pt` } : {})}
                    />
                  ))}
                </div>
              </div>
            </section>
          )}

          {tabellino.length > 0 && (
            <section
              aria-labelledby="box-score"
              className={`${starters.length > 0 ? "border-t border-border bg-card/40" : ""} py-12 md:py-16`}
            >
              <div className={container}>
                <SectionHeading eyebrow="Tutti i convocati" title="Tabellino completo" />
                <ul className="grid gap-2 lg:grid-cols-2">
                  {tabellino.map((e) => (
                    <li key={e.number}>
                      <button
                        type="button"
                        onClick={() => setSelected(e.player)}
                        className="group grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 bg-card p-3 text-left transition hover:bg-card/70 focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        <span className="relative size-14 overflow-hidden bg-background">
                          <img
                            src={e.player.photo}
                            alt=""
                            width={56}
                            height={56}
                            loading="lazy"
                            className="size-full object-cover object-top"
                          />
                        </span>
                        <span className="min-w-0">
                          <span className="flex items-center gap-2 font-display text-xs font-medium uppercase tracking-[0.25em] text-primary">
                            <span>
                              #{e.player.number}
                              {e.player.role ? ` · ${e.player.role}` : ""}
                            </span>
                            {e.starter && (
                              <span className="bg-primary px-1.5 py-0.5 text-[10px] tracking-widest text-primary-foreground">
                                Titolare
                              </span>
                            )}
                          </span>
                          <span className="block truncate font-display text-xl font-bold uppercase">
                            {e.player.firstName} {e.player.lastName}
                          </span>
                        </span>
                        <span className="text-right">
                          {e.points === null ? (
                            <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                              Non entrato
                            </span>
                          ) : (
                            <>
                              <span className="font-display text-3xl font-bold tabular-nums text-primary">
                                {e.points}
                              </span>
                              <span className="ml-1 text-xs font-medium uppercase tracking-widest text-muted-foreground">
                                pt
                              </span>
                            </>
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          )}
        </>
      )}
      <PlayerDialog player={selected} onClose={() => setSelected(null)} />
    </>
  );
}
