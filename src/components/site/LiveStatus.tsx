import { useQuery } from "@tanstack/react-query";
import { Radio, Tv } from "lucide-react";
import { useEffect, useState } from "react";

import { CLUB } from "@/data/club";
import { formatMatchDate, formatTime } from "@/data/format";
import { allMatches } from "@/lib/club-matches";
import { isClub } from "@/lib/fip";
import { getYoutubeLiveStatus } from "@/lib/youtube-live.functions";

const MIN = 60_000;
// Finestra in cui consideriamo la partita "in corso": da 10 minuti prima della palla a due a 2 ore dopo.
const BEFORE_MS = 10 * MIN;
const AFTER_MS = 120 * MIN;
// Quanto prima della partita mostriamo l'avviso "oggi si gioca" (6 ore).
const TODAY_MS = 6 * 60 * MIN;

const isUs = isClub;

function useNow(intervalMs = 30_000) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/**
 * Indicatore "diretta" per la Prima Squadra:
 *  - IN DIRETTA: YouTube conferma la live (se le chiavi API sono configurate)
 *    oppure la partita è nella finestra di gioco del calendario.
 *  - OGGI si gioca: la partita è nelle prossime ore.
 *  - Nulla: non viene mostrato niente.
 */
export function LiveStatus() {
  const now = useNow();

  const yt = useQuery({
    queryKey: ["youtube-live"],
    queryFn: () => getYoutubeLiveStatus(),
    refetchInterval: 60_000,
    staleTime: 30_000,
  });

  if (now === null) return null;

  const dated = allMatches.filter((f): f is typeof f & { date: string } => f.date !== null);
  const match = dated.find((f) => {
    const t = new Date(f.date).getTime();
    return now >= t - BEFORE_MS && now <= t + AFTER_MS;
  });
  const upcoming = dated.find((f) => {
    const t = new Date(f.date).getTime();
    return t - now > BEFORE_MS && t - now <= TODAY_MS;
  });

  const youtubeLive = yt.data?.live === true;
  const liveUrl = yt.data?.url ?? CLUB.social.youtube;
  const playing = Boolean(match) || youtubeLive;

  if (!playing && !upcoming) return null;

  const game = match ?? upcoming;
  const title = game ? `${game.home} vs ${game.away}` : "Diretta su YouTube";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`border-b ${playing ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card"}`}
    >
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          {playing ? (
            <span className="inline-flex shrink-0 items-center gap-2 bg-background px-2.5 py-1 font-display text-xs font-bold uppercase tracking-[0.2em] text-primary">
              <span className="relative flex size-2.5" aria-hidden>
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-75" />
                <span className="relative inline-flex size-2.5 rounded-full bg-primary" />
              </span>
              {youtubeLive ? "In diretta" : "Si gioca ora"}
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.2em] text-primary">
              <Radio className="size-4" aria-hidden />
              Oggi si gioca
            </span>
          )}
          <p className="truncate font-display text-sm font-semibold uppercase tracking-wide sm:text-base">
            {title}
            {game && (
              <span
                className={`ml-2 font-normal normal-case ${playing ? "opacity-80" : "text-muted-foreground"}`}
              >
                {isUs(game.home) ? "" : "(trasferta) "}
                {formatMatchDate(game.date)} · {formatTime(game.date)}
              </span>
            )}
          </p>
        </div>
        <a
          href={liveUrl}
          target="_blank"
          rel="noreferrer"
          className={`inline-flex items-center gap-2 px-4 py-2 font-display text-xs font-semibold uppercase tracking-widest transition ${
            playing
              ? "bg-background text-foreground hover:bg-background/85"
              : "bg-primary text-primary-foreground hover:bg-primary-deep"
          }`}
        >
          <Tv className="size-4" aria-hidden />
          {youtubeLive ? "Guarda la diretta" : "Guarda su YouTube"}
        </a>
      </div>
    </div>
  );
}
