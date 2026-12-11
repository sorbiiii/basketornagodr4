import { createFileRoute } from "@tanstack/react-router";

import { PageHero } from "@/components/site/SectionHeading";
import { StandingsTable } from "@/components/site/Standings";
import { container, seo } from "@/components/site/styles";
import { CLUB } from "@/data/club";

export const Route = createFileRoute("/classifica")({
  head: () => ({
    meta: seo(
      "Classifica DR4",
      "La classifica aggiornata del campionato DR4 con la posizione della Pallacanestro Nino Ronco Ornago.",
    ),
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHero
        eyebrow={`${CLUB.leagueLong} · ${CLUB.season}`}
        title="Classifica"
        text="La situazione del girone dopo l'ultima giornata disputata."
      />
      <section className="bg-paper py-12 text-paper-foreground md:py-16">
        <div className={`${container} max-w-4xl`}>
          <StandingsTable full />
          <p className="mt-4 text-xs text-paper-muted">
            G = giocate · V = vinte · P = perse · PF = punti fatti · PS = punti subiti · Pt = punti
          </p>
        </div>
      </section>
    </>
  );
}
