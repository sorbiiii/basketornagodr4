import { Camera, Play } from "lucide-react";
import { useState } from "react";

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { media } from "@/data/club";
import { cn } from "@/lib/utils";

export function MediaGallery() {
  const [index, setIndex] = useState<number | null>(null);
  const current = index === null ? undefined : media[index];

  return (
    <>
      <div className="grid auto-rows-[180px] grid-cols-2 gap-3 md:auto-rows-[220px] md:grid-cols-4">
        {media.map((m, i) => (
          <button
            key={m.title}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={`Apri: ${m.title}`}
            className={cn(
              "group relative isolate overflow-hidden bg-card text-left focus-visible:outline-2 focus-visible:outline-ring",
              i === 0 && "col-span-2 row-span-2",
            )}
          >
            <img
              src={m.image}
              alt=""
              width={1200}
              height={800}
              loading="lazy"
              className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            />
            <div className="absolute inset-0 -z-10 bg-linear-to-t from-background/90 via-background/10 to-transparent transition group-hover:from-primary-deep/80" />
            <span className="absolute top-3 left-3 flex items-center gap-1.5 bg-background/80 px-2 py-1 text-[10px] font-semibold uppercase tracking-widest">
              {m.kind === "Foto" ? <Camera className="size-3" /> : <Play className="size-3 fill-current" />}
              {m.kind}
            </span>
            <span className={cn("absolute inset-x-0 bottom-0 p-4 font-display font-semibold uppercase", i === 0 ? "text-2xl md:text-3xl" : "text-base")}>
              {m.title}
            </span>
          </button>
        ))}
      </div>
      <Dialog open={current !== undefined} onOpenChange={(o) => !o && setIndex(null)}>
        <DialogContent className="gap-0 border-border bg-card p-0 sm:max-w-4xl">
          {current && (
            <>
              <img src={current.image} alt={current.title} className="max-h-[70vh] w-full object-cover" />
              <div className="p-5">
                <DialogTitle className="font-display text-2xl font-bold uppercase">{current.title}</DialogTitle>
                <DialogDescription className="mt-1 text-sm text-muted-foreground">
                  {current.kind} · Stagione 2026/27
                </DialogDescription>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
