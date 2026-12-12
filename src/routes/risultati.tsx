import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, Clock, MapPin } from "lucide-react";

import { Countdown } from "@/components/site/Countdown";
import { PageHero, SectionHeading } from "@/components/site/SectionHeading";
import { ResultsList } from "@/components/site/Standings";
import { container, ctaClass, seo } from "@/components/site/styles";
import { formatMatchDate, formatTime } from "@/data/format";
import { useClubData } from "@/lib/club-matches";

export const Route = createFileRoute("/risultati")({
  head: () => ({
    meta: seo(
      "Risultati",
      "Risultati della Pallacanestro Nino Ronco Ornago: prossima partita e tutti i risultati recenti.",
    ),
  }),
  component: Page,
});

function Page() {
  const { next: nextMatch } = useClubData();
  return (
    <>
      <PageHero
        eyebrow="Stagione 2026/27"
        title="Risultati"
        text="Tutti i risultati della Prima Squadra, aggiornati in automatico dal sito FIP."
      />
      {nextMatch && (
        <section className="py-12 md:py-16">
          <div className={container}>
            <div className="relative isolate overflow-hidden border border-border bg-card p-6 md:p-10">
              <div className="speed-lines absolute inset-0 -z-10 opacity-40" aria-hidden />
              <p className="mb-5 font-display text-sm font-medium uppercase tracking-[0.3em] text-primary">
                Prossima partita
              </p>
              <div className="flex flex-wrap items-end justify-between gap-8">
                <div className="min-w-0">
                  <h2 className="text-4xl font-bold sm:text-5xl md:text-6xl">
                    {nextMatch.home}
                    <span className="block text-primary">vs {nextMatch.away}</span>
                  </h2>
                  <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <CalendarDays className="size-4 text-primary" />
                      {nextMatch.date ? formatMatchDate(nextMatch.date) : "Data da definire"}
                    </li>
                    {nextMatch.date && (
                      <li className="flex items-center gap-2">
                        <Clock className="size-4 text-primary" />
                        {formatTime(nextMatch.date)}
                      </li>
                    )}
                    {nextMatch.venue && (
                      <li className="flex items-center gap-2">
                        <MapPin className="size-4 text-primary" />
                        {nextMatch.venue}
                      </li>
                    )}
                  </ul>
                  <Link
                    to="/partita/$matchId"
                    params={{ matchId: nextMatch.id }}
                    className={`${ctaClass} mt-6 px-4`}
                  >
                    Dettagli partita
                  </Link>
                </div>
                {nextMatch.date && <Countdown target={nextMatch.date} />}
              </div>
            </div>
          </div>
        </section>
      )}
      <section className="pb-16 md:pb-24">
        <div className={container}>
          <SectionHeading eyebrow="Prima Squadra" title="Risultati" />
          <ResultsList />
        </div>
      </section>
    </>
  );
}
