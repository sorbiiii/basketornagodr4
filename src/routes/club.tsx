import { createFileRoute, redirect } from "@tanstack/react-router";

import logo from "@/assets/logo.webp";
import { Reveal } from "@/components/site/Reveal";
import { PageHero, SectionHeading } from "@/components/site/SectionHeading";
import { container, seo } from "@/components/site/styles";
import { CLUB } from "@/data/club";

export const Route = createFileRoute("/club")({
  // SEZIONE CLUB DISATTIVATA: chi apre /club torna alla home.
  // Per riattivarla: cancella le 3 righe qui sotto e togli il // davanti alla voce "Club" in NAV (src/data/club.ts).
  beforeLoad: () => {
    throw redirect({ to: "/" });
  },
  head: () => ({
    meta: seo(
      "Il Club",
      "La storia, i valori e la casa della Pallacanestro Nino Ronco Ornago: il basket di Ornago in DR4.",
    ),
  }),
  component: Page,
});

const values = [
  { title: "Cuore", text: "Giochiamo per il nostro paese e per chi ci sostiene dagli spalti, ogni singola partita." },
  { title: "Grinta", text: "Nessun pallone è perso. Difesa, sacrificio e voglia di lottare fino all'ultima sirena." },
  { title: "Ornago", text: "Siamo una comunità: famiglie, volontari, atleti e tifosi che crescono insieme." },
];

function Page() {
  return (
    <>
      <PageHero
        eyebrow="Chi siamo"
        title="Il Club"
        text="Una società di paese con una grande passione: far crescere la pallacanestro a Ornago."
      />
      <section className="py-12 md:py-20">
        <div className={`${container} grid items-center gap-12 lg:grid-cols-[2fr_3fr]`}>
          <img
            src={logo}
            alt="Logo Pallacanestro Nino Ronco Ornago"
            width={512}
            height={512}
            className="mx-auto w-full max-w-xs drop-shadow-[0_0_50px_var(--color-primary)] lg:max-w-sm"
          />
          <div>
            <SectionHeading eyebrow="La nostra storia" title="Nino Ronco Ornago" />
            <div className="space-y-4 text-muted-foreground md:text-lg">
              <p>
                La Pallacanestro Nino Ronco Ornago porta il basket nel cuore del paese: una Prima
                Squadra impegnata nel campionato {CLUB.league} e un settore giovanile che accompagna
                bambini e ragazzi dal Minibasket fino all'Under 19.
              </p>
              <p>
                La nostra casa è il {CLUB.venue}, dove ogni settimana si allenano e giocano tutte le
                nostre squadre e dove il pubblico rossonero non fa mai mancare il suo calore.
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="bg-paper py-12 text-paper-foreground md:py-20">
        <div className={container}>
          <SectionHeading eyebrow="I nostri valori" title="Cuore, grinta, Ornago" />
          <div className="grid gap-5 md:grid-cols-3">
            {values.map((v, i) => (
              <Reveal key={v.title} delay={i * 100}>
                <article className="h-full border-t-4 border-primary bg-paper-foreground/5 p-6">
                  <p className="font-display text-6xl font-bold text-primary">0{i + 1}</p>
                  <h3 className="mt-3 text-3xl font-bold">{v.title}</h3>
                  <p className="mt-3 text-sm text-paper-muted">{v.text}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
