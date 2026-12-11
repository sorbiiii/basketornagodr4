import { createFileRoute, Link } from "@tanstack/react-router";

import { NewsCard } from "@/components/site/News";
import { Reveal } from "@/components/site/Reveal";
import { PageHero } from "@/components/site/SectionHeading";
import { container, seo } from "@/components/site/styles";
import { NEWS_CATEGORIES, news, type NewsCategory } from "@/data/club";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/news/")({
  validateSearch: (search: Record<string, unknown>): { categoria?: NewsCategory } => {
    const value = search["categoria"];
    const match = NEWS_CATEGORIES.find((c) => c === value);
    return match ? { categoria: match } : {};
  },
  head: () => ({
    meta: seo(
      "News",
      "Tutte le notizie della Pallacanestro Nino Ronco Ornago: Prima Squadra, giovanili ed eventi del club.",
    ),
  }),
  component: NewsPage,
});

function NewsPage() {
  const { categoria } = Route.useSearch();
  const sorted = [...news].sort((a, b) => b.date.localeCompare(a.date));
  const list = categoria ? sorted.filter((n) => n.category === categoria) : sorted;
  const tab = (active: boolean) =>
    cn(
      "px-4 py-2 font-display text-sm font-medium uppercase tracking-wider transition",
      active ? "bg-primary text-primary-foreground" : "bg-card text-foreground/80 hover:text-foreground",
    );

  return (
    <>
      <PageHero
        eyebrow="Ultime notizie"
        title="News"
        text="Risultati, storie e appuntamenti: tutto quello che succede dentro e fuori dal campo."
      />
      <section className="py-12 md:py-16">
        <div className={container}>
          <nav aria-label="Filtra per categoria" className="mb-8 flex flex-wrap gap-2">
            <Link to="/news" className={tab(!categoria)} aria-current={!categoria ? "page" : undefined}>
              Tutte
            </Link>
            {NEWS_CATEGORIES.map((c) => (
              <Link
                key={c}
                to="/news"
                search={{ categoria: c }}
                className={tab(categoria === c)}
                aria-current={categoria === c ? "page" : undefined}
              >
                {c}
              </Link>
            ))}
          </nav>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((item, i) => (
              <Reveal key={item.slug} delay={(i % 3) * 100}>
                <NewsCard item={item} eager={i < 3} />
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
