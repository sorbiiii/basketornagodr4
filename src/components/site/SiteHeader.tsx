import { Link } from "@tanstack/react-router";
import { Facebook, Instagram, Youtube } from "lucide-react";
import { useEffect, useState } from "react";

import logo from "@/assets/logo.webp";
import { CLUB, NAV } from "@/data/club";
import { useClubData } from "@/lib/club-matches";
import { ctaClass } from "./styles";

export function SocialLinks({ className = "" }: { className?: string }) {
  const items = [
    { href: CLUB.social.instagram, label: "Instagram", Icon: Instagram },
    { href: CLUB.social.facebook, label: "Facebook", Icon: Facebook },
    { href: CLUB.social.youtube, label: "YouTube", Icon: Youtube },
  ];
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {items.map(({ href, label, Icon }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={label}
          className="grid size-9 place-items-center text-muted-foreground transition hover:text-primary"
        >
          <Icon className="size-4.5" />
        </a>
      ))}
    </div>
  );
}

/** Porta alla pagina della prossima partita (o al calendario se non ce ne sono). */
function NextMatchLink({ className, onClick }: { className: string; onClick?: () => void }) {
  const { next } = useClubData();
  const props = { className, ...(onClick ? { onClick } : {}), children: "Prossima Partita" };
  return next ? (
    <Link to="/partita/$matchId" params={{ matchId: next.id }} {...props} />
  ) : (
    <Link to="/calendario" {...props} />
  );
}

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  // Con il menu aperto: blocca lo scroll della pagina, Esc lo chiude,
  // e se la finestra diventa larga (menu desktop) si chiude da solo.
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const wide = window.matchMedia("(min-width: 1280px)");
    const onResize = () => {
      if (wide.matches) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onResize);
    };
  }, [open]);

  return (
    <header className="sticky top-0 z-50 shadow-md shadow-black/30">
      {/* Barra nera: sta sempre sopra il menu, quindi non sparisce mai. */}
      <div className="relative z-10 bg-black">
        <div className="mx-auto flex h-11 w-full max-w-[1500px] items-center gap-3 px-4 sm:h-12 sm:gap-4 sm:px-6">
          <Link
            to="/"
            onClick={close}
            className="flex shrink-0 items-center gap-2 sm:gap-3"
            aria-label={`${CLUB.name} - Home`}
          >
            <img src={logo} alt="" width={56} height={56} className="size-8 sm:size-9" />
            <span className="font-display text-base leading-none font-bold tracking-wide whitespace-nowrap uppercase sm:text-lg xl:max-2xl:hidden">
              Nino Ronco <span className="text-primary">Ornago</span>
            </span>
          </Link>

          <nav aria-label="Principale" className="ml-auto hidden items-center xl:flex">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="relative px-2.5 py-2 font-display text-[13px] font-medium uppercase tracking-wider whitespace-nowrap text-foreground/80 transition hover:text-foreground after:absolute after:inset-x-2.5 after:bottom-0 after:h-0.5 after:origin-left after:scale-x-0 after:bg-primary after:transition-transform hover:after:scale-x-100"
                activeProps={{ className: "text-foreground after:scale-x-100" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <SocialLinks className="hidden xl:flex" />

          <NextMatchLink
            className={`${ctaClass} ml-auto px-4 py-2.5 whitespace-nowrap max-sm:hidden xl:ml-0`}
          />

          {/* Pulsante menu: due linee che diventano una X (due linee oblique). */}
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Chiudi il menu" : "Apri il menu"}
            aria-expanded={open}
            aria-controls="menu-mobile"
            className="-mr-2.5 ml-auto grid size-11 shrink-0 place-items-center text-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring sm:ml-0 xl:hidden"
          >
            <span className="relative block h-6 w-6" aria-hidden>
              <span
                className={`absolute top-1/2 left-0 -mt-px h-0.5 w-6 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${
                  open ? "rotate-45" : "-translate-y-1"
                }`}
              />
              <span
                className={`absolute top-1/2 left-0 -mt-px h-0.5 w-6 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${
                  open ? "-rotate-45" : "translate-y-1"
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      {/* Menu a tutto schermo: scende da dietro la barra, che resta sempre visibile. */}
      <div
        id="menu-mobile"
        inert={!open}
        aria-hidden={!open}
        className={`fixed inset-0 z-0 h-dvh bg-black/80 pt-11 backdrop-blur-2xl transition-[opacity,transform,visibility] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] sm:pt-12 xl:hidden ${
          open ? "visible translate-y-0 opacity-100" : "invisible -translate-y-6 opacity-0"
        }`}
      >
        <div className="flex h-full flex-col overflow-y-auto">
          <nav
            aria-label="Menu mobile"
            className="flex flex-1 flex-col justify-center px-4 py-6 sm:px-6"
          >
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={close}
                className="border-l-2 border-transparent px-4 py-3 font-display text-3xl font-medium uppercase tracking-wide text-foreground/85 transition hover:border-primary hover:text-foreground"
                activeProps={{ className: "border-primary text-primary" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="shrink-0 space-y-4 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <NextMatchLink onClick={close} className={`${ctaClass} w-full`} />
            <SocialLinks className="justify-center" />
          </div>
        </div>
      </div>
    </header>
  );
}
