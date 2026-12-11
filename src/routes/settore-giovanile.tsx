import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock } from "lucide-react";

import news2 from "@/assets/news2.webp";
import { Reveal } from "@/components/site/Reveal";
import { PageHero, SectionHeading } from "@/components/site/SectionHeading";
import { FixturesTabs } from "@/components/site/Standings";
import { container, ctaClass, seo } from "@/components/site/styles";
import { youthTeams } from "@/data/club";

export const Route = createFileRoute("/settore-giovanile")({
  head: () => ({
    meta: seo(
      "Settore Giovanile",
      "Under 19, Under 17 e Minibasket: le squadre giovanili della Pallacanestro Nino Ronco Ornago, orari di allenamento e iscrizioni.",
    ),
  }),
  component: Page,
});

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Il nostro futuro"
        title="Settore Giovanile"
        text="Dal Minibasket all'Under 19: un percorso per crescere come atleti e come persone, con i colori di Ornago addosso."
      />
      <section className="py-12 md:py-16">
        <div className={`${container} grid gap-5 md:grid-cols-3`}>
          {youthTeams.map((t, i) => (
            <Reveal key={t.key} delay={i * 100}>
              <article className="group flex h-full flex-col border-t-4 border-primary bg-card p-6 transition hover:-translate-y-1">
                <p className="text-xs font-medium uppercase tracking-widest text-primary">{t.ages}</p>
                <h2 className="mt-2 text-4xl font-bold">{t.name}</h2>
                <p className="mt-4 flex-1 text-sm text-muted-foreground">{t.text}</p>
                <p className="mt-6 flex items-start gap-2 border-t border-border pt-4 text-sm">
                  <Clock className="mt-0.5 size-4 shrink-0 text-primary" />
                  {t.training}
                </p>
              </article>
            </Reveal>
          ))}
        </div>
      </section>
      <section className="bg-paper py-12 text-paper-foreground md:py-16">
        <div className={`${container} grid items-start gap-12 lg:grid-cols-2`}>
          <div>
            <SectionHeading eyebrow="In arrivo" title="Prossime gare" />
            <FixturesTabs />
          </div>
          <div className="relative isolate overflow-hidden bg-background p-8 text-foreground md:p-10">
            <img
              src={news2}
              alt=""
              width={1200}
              height={800}
              loading="lazy"
              className="absolute inset-0 -z-20 size-full object-cover"
            />
            <div className="absolute inset-0 -z-10 bg-background/80" aria-hidden />
            <p className="mb-3 font-display text-sm font-medium uppercase tracking-[0.3em] text-primary">
              Iscrizioni aperte
            </p>
            <h2 className="text-4xl font-bold md:text-5xl">Vieni a provare</h2>
            <p className="mt-4 max-w-md text-foreground/80">
              Il primo allenamento di prova è gratuito. Scrivici e ti diremo quando passare in
              palestra.
            </p>
            <Link to="/contatti" className={`${ctaClass} mt-8`}>
              Contattaci
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
