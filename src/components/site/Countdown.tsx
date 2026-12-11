import { useEffect, useState } from "react";

const pad = (n: number) => String(n).padStart(2, "0");

// Rendered on the client only: the server cannot know the visitor's "now".
export function Countdown({ target }: { target: string }) {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const diff = now === null ? null : new Date(target).getTime() - now;

  if (diff !== null && diff <= 0) {
    return (
      <p className="font-display text-2xl font-bold uppercase tracking-wide text-primary">
        Palla a due!
      </p>
    );
  }

  const s = diff === null ? null : Math.floor(diff / 1000);
  const parts = [
    { label: "Giorni", value: s === null ? null : Math.floor(s / 86400) },
    { label: "Ore", value: s === null ? null : Math.floor((s % 86400) / 3600) },
    { label: "Min", value: s === null ? null : Math.floor((s % 3600) / 60) },
    { label: "Sec", value: s === null ? null : s % 60 },
  ];

  return (
    <div role="timer" aria-label="Conto alla rovescia" className="flex gap-2">
      {parts.map((p) => (
        <div key={p.label} className="w-14 bg-background px-1 py-2 text-center sm:w-16">
          <div className="font-display text-2xl font-bold tabular-nums sm:text-3xl">
            {p.value === null ? "--" : pad(p.value)}
          </div>
          <div className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
            {p.label}
          </div>
        </div>
      ))}
    </div>
  );
}
