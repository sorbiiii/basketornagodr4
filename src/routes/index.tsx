import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import heroImg from "@/assets/hero.webp";
import logo from "@/assets/logo.webp";
import { MatchCenter } from "@/components/site/MatchCenter";
import { MediaGallery } from "@/components/site/MediaGallery";
import { NewsCard } from "@/components/site/News";
import { Reveal } from "@/components/site/Reveal";
import { RosterCarousel } from "@/components/site/Roster";
import { SectionHeading } from "@/components/site/SectionHeading";
import { FixturesTabs, ResultsList, StandingsTable } from "@/components/site/Standings";
import { container, ctaClass, ghostClass, seo } from "@/components/site/styles";
import { CLUB, news } from "@/data/club";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: seo(
      "Nino, Ronco, Ornago",
      "Sito ufficiale della Pallacanestro Nino Ronco Ornago: ultime news, Prima Squadra, prossima partita, classifica DR4 e settore giovanile.",
    ),
  }),
  component: Index,
});

function MoreLink({ to, label, paper = false }: { to: "/news" | "/prima-squadra" | "/classifica" | "/risultati"; label: string; paper?: boolean }) {
  return (
    <Link
      to={to}
      className={`group inline-flex items-center gap-2 font-display text-sm font-medium uppercase tracking-widest transition hover:text-primary ${paper ? "text-paper-foreground" : "text-foreground"}`}
    >
      {label}
      <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-1" />
    </Link>
  );
}

function Index() {
  const [featured, ...rest] = [...news].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <img
          src={heroImg}
          alt=""
          fetchPriority="high"
          width={1536}
          height={1024}
          className="absolute inset-0 -z-20 size-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-r from-background via-background/75 to-background/20" aria-hidden />
        <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-linear-to-t from-background to-transparent" aria-hidden />
        <div className="speed-lines absolute inset-y-0 right-0 -z-10 w-1/2 opacity-40" aria-hidden />

        <div className={`${container} grid min-h-[640px] items-center gap-10 py-20 md:min-h-[720px] lg:grid-cols-[3fr_2fr]`}>
          <div>
            <p className="mb-6 inline-flex items-center gap-3 bg-primary px-4 py-1.5 font-display text-xs font-semibold uppercase tracking-[0.15em] sm:text-sm sm:tracking-[0.25em] text-primary-foreground">
              Stagione {CLUB.season} · Campionato {CLUB.league}
            </p>
            <h1 className="text-[clamp(3.75rem,13vw,10rem)] leading-[0.95] font-bold">
              Nino,
              <br />
              Ronco,
              <br />
              <span className="text-primary">Ornago.</span>
            </h1>
            <p className="mt-7 max-w-xl text-base text-foreground/80 md:text-lg">
              Vieni a tifare la squadra durante la prossima partita, l'ingresso è libero.
            </p>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link to="/calendario" className={ctaClass}>
                Prossima partita
                <ArrowRight className="size-4" />
              </Link>
              <Link to="/prima-squadra" className={ghostClass}>
                Scopri la squadra
              </Link>
            </div>
          </div>
          <img
            src={logo}
            alt="Logo Pallacanestro Nino Ronco Ornago"
            width={512}
            height={512}
            className="mx-auto hidden w-full max-w-md drop-shadow-[0_0_60px_var(--color-primary)] lg:block"
          />
        </div>
      </section>

      <MatchCenter />

      <section aria-labelledby="home-news" className="py-16 md:py-24">
        <div className={container}>
          <Reveal>
            <SectionHeading
              eyebrow="Ultime notizie"
              title="News"
              action={<MoreLink to="/news" label="Tutte le news" />}
            />
          </Reveal>
          <div className="grid gap-5 lg:grid-cols-[3fr_2fr]">
            {featured && (
              <Reveal>
                <NewsCard item={featured} size="large" />
              </Reveal>
            )}
            <div className="grid gap-5">
              {rest.slice(0, 3).map((item, i) => (
                <Reveal key={item.slug} delay={(i + 1) * 100}>
                  <NewsCard item={item} size="row" />
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section aria-labelledby="home-roster" className="relative isolate overflow-hidden border-y border-border bg-card/40 py-16 md:py-24">
        <div className="speed-lines absolute inset-0 -z-10 opacity-25" aria-hidden />
        <div className={container}>
          <Reveal>
            <SectionHeading
              eyebrow={`Roster ${CLUB.season}`}
              title="Prima Squadra"
              action={<MoreLink to="/prima-squadra" label="Roster completo" />}
            />
          </Reveal>
          <Reveal>
            <RosterCarousel />
          </Reveal>
        </div>
      </section>

      <section className="bg-paper py-16 text-paper-foreground md:py-24">
        <div className={`${container} grid gap-12 lg:grid-cols-3`}>
          <Reveal>
            <SectionHeading
              eyebrow={`Campionato ${CLUB.league}`}
              title="Classifica"
              action={<MoreLink to="/classifica" label="Dettagli" paper />}
            />
            <StandingsTable />
          </Reveal>
          <Reveal delay={150}>
            <SectionHeading eyebrow="In arrivo" title="Prossime gare" />
            <FixturesTabs limit={5} />
          </Reveal>
          <Reveal delay={300}>
            <SectionHeading
              eyebrow="Prima Squadra"
              title="Risultati"
              action={<MoreLink to="/risultati" label="Dettagli" paper />}
            />
            <ResultsList tone="paper" />
          </Reveal>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className={container}>
          <Reveal>
            <SectionHeading
              eyebrow="Media"
              title="Foto & Highlights"
              action={
                <a
                  href={CLUB.social.youtube}
                  target="_blank"
                  rel="noreferrer"
                  className="group inline-flex items-center gap-2 font-display text-sm font-medium uppercase tracking-widest transition hover:text-primary"
                >
                  Canale YouTube
                  <ArrowRight className="size-4 text-primary transition-transform group-hover:translate-x-1" />
                </a>
              }
            />
          </Reveal>
          <Reveal>
            <MediaGallery />
          </Reveal>
        </div>
      </section>
    </>
  );
}
