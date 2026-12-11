import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { container, ghostClass, seo } from "@/components/site/styles";
import { news } from "@/data/club";
import { formatNewsDate } from "@/data/format";

function Missing() {
  return (
    <div className={`${container} py-24 text-center`}>
      <h1 className="text-5xl font-bold">Notizia non trovata</h1>
      <p className="mt-4 text-muted-foreground">Questa notizia non esiste o non è più disponibile.</p>
      <Link to="/news" className={`${ghostClass} mt-8`}>
        Tutte le news
      </Link>
    </div>
  );
}

export const Route = createFileRoute("/news/$slug")({
  loader: ({ params }) => {
    const item = news.find((n) => n.slug === params.slug);
    if (!item) throw notFound();
    return item;
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [...seo(loaderData.title, loaderData.excerpt), { property: "og:type", content: "article" }]
      : [...seo("News", "Notizie del club."), { name: "robots", content: "noindex" }],
  }),
  component: Article,
  notFoundComponent: Missing,
  errorComponent: Missing,
});

function Article() {
  const item = Route.useLoaderData();
  return (
    <article>
      <header className="relative isolate overflow-hidden">
        <img
          src={item.image}
          alt=""
          fetchPriority="high"
          width={1200}
          height={800}
          className="absolute inset-0 -z-20 size-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/70 to-background/30" aria-hidden />
        <div className={`${container} flex min-h-[440px] max-w-4xl flex-col justify-end py-12 md:min-h-[520px]`}>
          <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
            <span className="bg-primary px-2.5 py-1 font-display font-semibold uppercase tracking-widest text-primary-foreground">
              {item.category}
            </span>
            <time dateTime={item.date} className="text-foreground/80">
              {formatNewsDate(item.date)}
            </time>
          </div>
          <h1 className="text-4xl font-bold sm:text-5xl md:text-6xl">{item.title}</h1>
        </div>
      </header>
      <div className={`${container} max-w-4xl py-12`}>
        <p className="border-l-4 border-primary pl-5 text-lg font-medium text-foreground/90 md:text-xl">
          {item.excerpt}
        </p>
        <div className="mt-8 space-y-5 text-base leading-relaxed text-muted-foreground md:text-lg">
          {item.body.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        {item.auto && (
          <p className="mt-8 border-t border-border pt-4 text-xs text-muted-foreground">
            Articolo redatto automaticamente a partire dai dati ufficiali FIP e dai tabellini della squadra.
          </p>
        )}
        <Link to="/news" className={`${ghostClass} mt-10`}>
          <ArrowLeft className="size-4" />
          Tutte le news
        </Link>
      </div>
    </article>
  );
}
