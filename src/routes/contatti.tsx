import { createFileRoute } from "@tanstack/react-router";
import { Mail, MapPin, ShoppingBag } from "lucide-react";

import { SocialLinks } from "@/components/site/SiteHeader";
import { PageHero } from "@/components/site/SectionHeading";
import { container, ctaClass, seo } from "@/components/site/styles";
import { CLUB } from "@/data/club";

export const Route = createFileRoute("/contatti")({
  head: () => ({
    meta: seo(
      "Shop & Contatti",
      "Contatta la Pallacanestro Nino Ronco Ornago: dove siamo, email, social e informazioni sul materiale ufficiale del club.",
    ),
  }),
  component: Page,
});

function Page() {
  const card = "border-t-4 border-primary bg-card p-6 md:p-8";
  return (
    <>
      <PageHero
        eyebrow="Scrivici"
        title="Shop / Contatti"
        text="Informazioni su iscrizioni, partite, sponsorizzazioni e materiale ufficiale del club."
      />
      <section className="py-12 md:py-20">
        <div className={`${container} grid gap-5 md:grid-cols-3`}>
          <article className={card}>
            <MapPin className="size-7 text-primary" />
            <h2 className="mt-4 text-3xl font-bold">Dove siamo</h2>
            <address className="mt-3 text-muted-foreground not-italic">
              {CLUB.venue}
              <br />
              {CLUB.address}
            </address>
            <a
              href="https://www.google.com/maps/search/?api=1&query=Palazzetto+dello+Sport+Via+Carlo+Porta+1+Ornago+MB"
              target="_blank"
              rel="noreferrer"
              className="mt-5 inline-block font-display text-sm font-medium uppercase tracking-widest text-primary hover:underline"
            >
              Apri la mappa →
            </a>
          </article>
          <article className={card}>
            <Mail className="size-7 text-primary" />
            <h2 className="mt-4 text-3xl font-bold">Contatti</h2>
            <p className="mt-3 text-muted-foreground">
              Per iscrizioni, informazioni e sponsorizzazioni scrivi alla segreteria.
            </p>
            <a href={`mailto:${CLUB.email}`} className={`${ctaClass} mt-5 px-4 normal-case tracking-normal`}>
              {CLUB.email}
            </a>
            <SocialLinks className="mt-4 -ml-2" />
          </article>
          <article className={card}>
            <ShoppingBag className="size-7 text-primary" />
            <h2 className="mt-4 text-3xl font-bold">Shop</h2>
            <p className="mt-3 text-muted-foreground">
              Canotte, felpe e sciarpe ufficiali sono disponibili al {CLUB.venue} nei giorni di gara.
              Per ordini e taglie scrivi alla segreteria.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
