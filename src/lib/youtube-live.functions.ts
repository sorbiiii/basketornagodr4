import { createServerFn } from "@tanstack/react-start";

export type YoutubeLiveStatus = {
  /** true solo se YouTube conferma che il canale è in diretta in questo momento */
  live: boolean;
  /** link diretto alla diretta (se live) */
  url: string | null;
  /** false se la chiave API non è configurata: in quel caso il sito usa solo il calendario */
  configured: boolean;
};

const OFFLINE: YoutubeLiveStatus = { live: false, url: null, configured: false };

// Cache in memoria (per istanza del server) per non consumare la quota gratuita di YouTube.
let cache: { at: number; value: YoutubeLiveStatus } | null = null;
const CACHE_MS = 60_000;

/**
 * Controlla se il canale YouTube è in diretta.
 * Richiede due variabili d'ambiente (Secrets):
 *   YOUTUBE_API_KEY     -> chiave API di YouTube Data API v3
 *   YOUTUBE_CHANNEL_ID  -> ID del canale (inizia con "UC...")
 * Costa ~2 unità di quota per controllo (quota gratuita: 10.000 al giorno).
 */
export const getYoutubeLiveStatus = createServerFn({ method: "GET" }).handler(
  async (): Promise<YoutubeLiveStatus> => {
    const key = process.env["YOUTUBE_API_KEY"];
    const channelId = process.env["YOUTUBE_CHANNEL_ID"];
    if (!key || !channelId || !channelId.startsWith("UC")) return OFFLINE;

    if (cache && Date.now() - cache.at < CACHE_MS) return cache.value;

    try {
      // La playlist "uploads" del canale ha lo stesso ID con "UU" al posto di "UC".
      const uploads = `UU${channelId.slice(2)}`;
      const listRes = await fetch(
        `https://www.googleapis.com/youtube/v3/playlistItems?part=contentDetails&maxResults=5&playlistId=${uploads}&key=${key}`,
      );
      if (!listRes.ok) throw new Error(`playlistItems ${listRes.status}`);
      const list = (await listRes.json()) as {
        items?: { contentDetails?: { videoId?: string } }[];
      };
      const ids = (list.items ?? [])
        .map((i) => i.contentDetails?.videoId)
        .filter((v): v is string => Boolean(v));

      let value: YoutubeLiveStatus = { live: false, url: null, configured: true };
      if (ids.length > 0) {
        const vidRes = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=snippet,liveStreamingDetails&id=${ids.join(",")}&key=${key}`,
        );
        if (!vidRes.ok) throw new Error(`videos ${vidRes.status}`);
        const vids = (await vidRes.json()) as {
          items?: {
            id: string;
            snippet?: { liveBroadcastContent?: string };
          }[];
        };
        const live = (vids.items ?? []).find((v) => v.snippet?.liveBroadcastContent === "live");
        if (live) {
          value = { live: true, url: `https://www.youtube.com/watch?v=${live.id}`, configured: true };
        }
      }
      cache = { at: Date.now(), value };
      return value;
    } catch (error) {
      console.error("YouTube live check failed", error);
      return { live: false, url: null, configured: true };
    }
  },
);
