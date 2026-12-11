const base =
  "inline-flex items-center justify-center gap-2 px-6 py-3 font-display text-sm font-semibold uppercase tracking-widest transition duration-200 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

export const ctaClass = `${base} bg-primary text-primary-foreground shadow-glow hover:bg-primary-deep`;
export const ghostClass = `${base} border border-foreground/40 text-foreground hover:border-foreground hover:bg-foreground hover:text-background`;
export const container = "mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8";

export function seo(title: string, description: string) {
  const full = `${title} | Pallacanestro Nino Ronco Ornago`;
  return [
    { title: full },
    { name: "description", content: description },
    { property: "og:title", content: full },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
}
