import { Link } from "@tanstack/react-router";
import { Facebook, Instagram, Menu, X, Youtube } from "lucide-react";
import { useState } from "react";

import logo from "@/assets/logo.webp";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { CLUB, NAV } from "@/data/club";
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

export function SiteHeader() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 bg-black shadow-md shadow-black/30 transition-shadow duration-300">
      <div className="mx-auto flex h-11 w-full max-w-[1500px] items-center gap-3 px-4 sm:h-12 sm:gap-4 sm:px-6">
        <Link
          to="/"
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

        <Link
          to="/calendario"
          className={`${ctaClass} ml-auto px-4 py-2.5 whitespace-nowrap max-sm:hidden xl:ml-0`}
        >
          Prossima Partita
        </Link>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            asChild
          >
            <button
              aria-label={open ? "Chiudi il menu" : "Apri il menu"}
              className="-mr-2.5 ml-auto grid size-11 shrink-0 place-items-center text-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring sm:ml-0 xl:hidden transition-transform duration-300"
            >
              {open ? (
                <X className="size-6 hamburger-open" />
              ) : (
                <Menu className="size-6 hamburger-closed" />
              )}
            </button>
          </SheetTrigger>
          {/* Menu a tutto schermo: scende dall'alto, sfondo scuro semitrasparente sfocato. */}
          <SheetContent
            side="top"
            hideClose
            overlayClassName="bg-transparent"
            className="h-dvh gap-0 border-0 bg-black/70 p-0 shadow-none backdrop-blur-2xl"
          >
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <div className="flex h-full flex-col overflow-y-auto">
              <div className="mx-auto flex h-11 w-full max-w-[1500px] shrink-0 items-center gap-3 px-4 sm:h-12 sm:px-6">
                <Link
                  to="/"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2"
                  aria-label={`${CLUB.name} - Home`}
                >
                  <img src={logo} alt="" width={56} height={56} className="size-8" />
                  <span className="font-display text-base leading-none font-bold tracking-wide whitespace-nowrap uppercase">
                    Nino Ronco <span className="text-primary">Ornago</span>
                  </span>
                </Link>
                <SheetClose
                  aria-label="Chiudi il menu"
                  className="-mr-2.5 ml-auto grid size-11 shrink-0 place-items-center text-foreground focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-ring"
                >
                  <X className="size-6" />
                </SheetClose>
              </div>
              <nav
                aria-label="Menu mobile"
                className="flex flex-1 flex-col justify-center px-4 py-6 sm:px-6"
              >
                {NAV.map((item) => (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setOpen(false)}
                    className="border-l-2 border-transparent px-4 py-3 font-display text-3xl font-medium uppercase tracking-wide text-foreground/85 transition hover:border-primary hover:text-foreground"
                    activeProps={{ className: "border-primary text-primary" }}
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="shrink-0 space-y-4 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
                <Link
                  to="/calendario"
                  onClick={() => setOpen(false)}
                  className={`${ctaClass} w-full`}
                >
                  Prossima Partita
                </Link>
                <SocialLinks className="justify-center" />
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
