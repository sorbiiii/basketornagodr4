import { ChevronLeft, ChevronRight } from "lucide-react";
import { useState } from "react";

import { Carousel, CarouselContent, CarouselItem, type CarouselApi } from "@/components/ui/carousel";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { players, type Player } from "@/data/club";

export function PlayerCard({
  player,
  onOpen,
  badge,
}: {
  player: Player;
  onOpen: () => void;
  /** Etichetta opzionale in alto a sinistra (es. i punti della partita). */
  badge?: string;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`${player.firstName} ${player.lastName}, numero ${player.number}${player.role ? `, ${player.role}` : ""}`}
      className="group relative isolate block aspect-3/4 w-full overflow-hidden bg-card text-left focus-visible:outline-2 focus-visible:outline-ring"
    >
      <img
        src={player.photo}
        alt=""
        width={720}
        height={1080}
        loading="lazy"
        className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
      />
      <div className="absolute inset-0 -z-10 bg-linear-to-t from-background via-background/20 to-transparent" />
      {badge && (
        <span className="absolute top-3 left-3 bg-primary px-2.5 py-1 font-display text-sm font-bold uppercase tracking-wider text-primary-foreground">
          {badge}
        </span>
      )}
      <span className="absolute top-2 right-4 font-display text-8xl leading-none font-bold text-primary drop-shadow-lg transition-transform duration-300 group-hover:-translate-y-1 md:text-9xl">
        {player.number}
      </span>
      <div className="absolute inset-x-0 bottom-0 p-5">
        {player.role && (
          <p className="mb-1 font-display text-xs font-medium uppercase tracking-[0.3em] text-primary">
            {player.role}
          </p>
        )}
        <p className="font-display text-lg leading-none uppercase text-foreground/80">
          {player.firstName}
        </p>
        <p className="font-display text-3xl leading-none font-bold uppercase">{player.lastName}</p>
        <p className="mt-3 max-h-0 overflow-hidden text-xs font-medium uppercase tracking-widest text-foreground/70 transition-all duration-300 group-hover:max-h-6 group-focus-visible:max-h-6">
          Scheda giocatore →
        </p>
      </div>
      <span className="absolute bottom-0 left-0 h-1 w-full origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100" />
    </button>
  );
}

export function PlayerDialog({ player, onClose }: { player: Player | null; onClose: () => void }) {
  return (
    <Dialog open={player !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[92vh] gap-0 overflow-y-auto border-border bg-card p-0 sm:max-w-3xl">
        {player && (
          <div className="grid sm:grid-cols-[2fr_3fr]">
            <div className="relative aspect-4/3 overflow-hidden sm:aspect-auto sm:min-h-[460px]">
              <img
                src={player.photo}
                alt={`${player.firstName} ${player.lastName} in azione`}
                className="absolute inset-0 size-full object-cover object-top"
              />
              <span className="absolute bottom-2 left-4 font-display text-8xl leading-none font-bold text-primary drop-shadow-lg">
                {player.number}
              </span>
            </div>
            <div className="p-6 sm:p-8">
              {player.role && (
                <p className="mb-2 font-display text-xs font-medium uppercase tracking-[0.3em] text-primary">
                  {player.role}
                </p>
              )}
              <DialogTitle className="font-display text-4xl leading-none font-bold uppercase sm:text-5xl">
                <span className="block text-2xl font-medium text-foreground/75">{player.firstName}</span>
                {player.lastName}
              </DialogTitle>
              {(player.height || player.born) && (
                <dl className="mt-5 flex gap-8 text-sm">
                  {player.height && (
                    <div>
                      <dt className="text-xs uppercase tracking-widest text-muted-foreground">Altezza</dt>
                      <dd className="font-display text-xl font-semibold">{player.height}</dd>
                    </div>
                  )}
                  {player.born && (
                    <div>
                      <dt className="text-xs uppercase tracking-widest text-muted-foreground">Anno</dt>
                      <dd className="font-display text-xl font-semibold">{player.born}</dd>
                    </div>
                  )}
                </dl>
              )}
              <DialogDescription
                className={player.bio ? "mt-5 text-sm leading-relaxed text-muted-foreground" : "sr-only"}
              >
                {player.bio || "Scheda giocatore"}
              </DialogDescription>
              <p className="mt-6 mb-3 font-display text-xs font-medium uppercase tracking-[0.3em] text-muted-foreground">
                Statistiche stagionali
              </p>
              <dl className="grid grid-cols-2 gap-2">
                {player.stats.map((s) => (
                  <div key={s.label} className="bg-background px-2 py-3 text-center">
                    <dd className="font-display text-2xl font-bold tabular-nums text-primary sm:text-3xl">
                      {s.value}
                    </dd>
                    <dt className="mt-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      {s.label}
                    </dt>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function RosterGrid() {
  const [selected, setSelected] = useState<Player | null>(null);
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {players.map((p) => (
          <PlayerCard key={p.number} player={p} onOpen={() => setSelected(p)} />
        ))}
      </div>
      <PlayerDialog player={selected} onClose={() => setSelected(null)} />
    </>
  );
}

export function RosterCarousel() {
  const [selected, setSelected] = useState<Player | null>(null);
  const [api, setApi] = useState<CarouselApi>();
  const arrow =
    "grid size-12 place-items-center border border-border text-foreground transition hover:border-primary hover:bg-primary";

  return (
    <>
      <Carousel setApi={setApi} opts={{ align: "start", loop: true }} aria-label="Giocatori della Prima Squadra">
        <CarouselContent className="-ml-4">
          {players.map((p) => (
            <CarouselItem key={p.number} className="basis-[78%] pl-4 sm:basis-1/2 md:basis-1/3 lg:basis-1/4">
              <PlayerCard player={p} onOpen={() => setSelected(p)} />
            </CarouselItem>
          ))}
        </CarouselContent>
      </Carousel>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" aria-label="Giocatori precedenti" className={arrow} onClick={() => api?.scrollPrev()}>
          <ChevronLeft className="size-5" />
        </button>
        <button type="button" aria-label="Giocatori successivi" className={arrow} onClick={() => api?.scrollNext()}>
          <ChevronRight className="size-5" />
        </button>
      </div>
      <PlayerDialog player={selected} onClose={() => setSelected(null)} />
    </>
  );
}
