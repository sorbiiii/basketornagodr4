import { Link } from "@tanstack/react-router";
import { Mail, MapPin } from "lucide-react";

import logo from "@/assets/logo.webp";
//import { CLUB, NAV, sponsors } from "@/data/club";
import { CLUB, NAV } from "@/data/club";
import { SocialLinks } from "./SiteHeader";
import { container } from "./styles";

/*export function Sponsors() {
  return (
    <section aria-labelledby="sponsor-title" className="bg-paper py-12 text-paper-foreground">
      <div className={container}>
        <h2
          id="sponsor-title"
          className="mb-8 text-center text-sm font-medium tracking-[0.3em] text-paper-muted"
        >
          Sponsor & Partner
        </h2>
        <ul className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
          {sponsors.map((name) => (
            <li
              key={name}
              className="text-center font-display text-xl font-bold uppercase tracking-tight text-paper-foreground/45 transition hover:text-paper-foreground"
            >
              {name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}*/

export function SiteFooter() {
  return (
    <footer className="border-t-4 border-primary bg-background">
      <div className={`${container} grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]`}>
        <div>
          <div className="flex items-center gap-4">
            <img src={logo} alt="" width={80} height={80} loading="lazy" className="size-20" />
            <p className="font-display text-2xl leading-none font-bold uppercase">
              Pallacanestro
              <br />
              Nino Ronco <span className="text-primary">Ornago</span>
            </p>
          </div>
          <p className="mt-5 max-w-sm text-sm text-muted-foreground">
            Cuore, grinta, Ornago. La pallacanestro del nostro paese, dal Minibasket alla Prima
            Squadra.
          </p>
          <SocialLinks className="mt-4 -ml-2" />
        </div>

        <div>
          <h3 className="mb-4 text-lg font-semibold tracking-wide">Link rapidi</h3>
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm md:grid-cols-1">
            {NAV.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="text-muted-foreground transition hover:text-primary">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="mb-4 text-lg font-semibold tracking-wide">Dove siamo</h3>
          <address className="space-y-3 text-sm text-muted-foreground not-italic">
            <p className="flex gap-3">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
              <span>
                {CLUB.venue}
                <br />
                {CLUB.address}
              </span>
            </p>
            {/*
              <p className="flex gap-3">
                <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
                <a href={`mailto:${CLUB.email}`} className="transition hover:text-primary">
                  {CLUB.email}
                </a>
              </p>
            */}
          </address>
        </div>
      </div>
      <div className="border-t border-border">
        <p className={`${container} py-5 text-xs text-muted-foreground`}>
          © 2026 {CLUB.name} · Stagione {CLUB.season} · Campionato {CLUB.league}
        </p>
      </div>
    </footer>
  );
}
