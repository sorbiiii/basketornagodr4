import { createFileRoute } from "@tanstack/react-router";

import { RosterGrid } from "@/components/site/Roster";
import { PageHero, SectionHeading } from "@/components/site/SectionHeading";
import { container, seo } from "@/components/site/styles";
import { CLUB, staff } from "@/data/club";

export const Route = createFileRoute("/prima-squadra")({
  head: () => ({
    meta: seo(
      "Prima Squadra",
      "Il roster della Prima Squadra della Pallacanestro Nino Ronco Ornago: giocatori, ruoli, numeri e staff tecnico.",
    ),
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHero
        eyebrow={`Roster ${CLUB.season}`}
        title="Prima Squadra"
        text={`I giocatori che difendono i nostri colori nel campionato ${CLUB.league}. Tocca una scheda per bio e statistiche.`}
      />
      <section className="py-12 md:py-16">
        <div className={container}>
          <RosterGrid />
        </div>
      </section>
      <section className="border-t border-border bg-card/40 py-12 md:py-16">
        <div className={container}>
          <SectionHeading eyebrow="In panchina" title="Staff tecnico" />
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {staff.map((s) => (
              <li key={s.role} className="border-l-4 border-primary bg-card p-5">
                <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">{s.role}</p>
                <p className="mt-1 font-display text-2xl font-bold uppercase">{s.name}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
