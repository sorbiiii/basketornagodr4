import type { ReactNode } from "react";

export function SectionHeading({
  eyebrow,
  title,
  action,
}: {
  eyebrow: string;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 md:mb-12">
      <div className="min-w-0">
        <p className="mb-3 flex items-center gap-3 font-display text-sm font-medium uppercase tracking-[0.3em] text-primary">
          <span className="h-0.5 w-10 bg-primary" aria-hidden />
          {eyebrow}
        </p>
        <h2 className="text-4xl font-bold sm:text-5xl md:text-6xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function PageHero({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <section className="relative isolate overflow-hidden border-b border-border bg-card">
      <div className="speed-lines absolute inset-0 -z-10 opacity-60" aria-hidden />
      <div className="absolute inset-y-0 left-0 -z-10 w-2/3 bg-linear-to-r from-background to-transparent" aria-hidden />
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 md:py-20 lg:px-8">
        <p className="mb-3 flex items-center gap-3 font-display text-sm font-medium uppercase tracking-[0.3em] text-primary">
          <span className="h-0.5 w-10 bg-primary" aria-hidden />
          {eyebrow}
        </p>
        <h1 className="text-5xl font-bold sm:text-6xl md:text-7xl">{title}</h1>
        <p className="mt-5 max-w-2xl text-base text-muted-foreground md:text-lg">{text}</p>
      </div>
    </section>
  );
}
