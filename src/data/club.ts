import news1 from "@/assets/news1.webp";
import news2 from "@/assets/news2.webp";
import news3 from "@/assets/news3.webp";
import news4 from "@/assets/news4.webp";
import hero from "@/assets/hero.webp";
import logo from "@/assets/logo.webp";
import { playerSeasonStats } from "@/lib/club-matches";
import generated from "./matches.generated.json";
import generatedNews from "./news.generated.json";

// All club content lives here so it can be swapped for real data in one place.

export const CLUB = {
  name: "Pallacanestro Nino Ronco Ornago",
  shortName: "Nino Ronco Ornago",
  season: "2026/27",
  league: "DR4",
  leagueLong: "Divisione Regionale 4",
  venue: "Palazzetto di Ornago",
  address: "Palazzetto dello Sport, Via Carlo Porta 1, 20876 Ornago (MB)",
  //email: "info@ninoroncoornago.it",
  social: {
    instagram: "https://www.instagram.com/basketornagodr4/",
    facebook: "https://www.facebook.com/profile.php?id=61596881469457",
    youtube: "https://www.youtube.com/@NinoRoncoOrnagoDR4Live",
  },
} as const;

export const NAV = [
  { to: "/news", label: "News" },
  { to: "/prima-squadra", label: "Prima Squadra" },
  { to: "/calendario", label: "Calendario" },
  { to: "/risultati", label: "Risultati" },
  { to: "/classifica", label: "Classifica" },
  //{ to: "/settore-giovanile", label: "Settore Giovanile" },
  //{ to: "/club", label: "Club" },
  //{ to: "/contatti", label: "Shop / Contatti" },
] as const;

//export type NewsCategory = "Prima Squadra" | "Giovanili" | "Eventi";
export type NewsCategory = "DR4" | "Eventi";
//export const NEWS_CATEGORIES: NewsCategory[] = ["Prima Squadra", "Giovanili", "Eventi"];
export const NEWS_CATEGORIES: NewsCategory[] = ["DR4", "Eventi"];

export type NewsItem = {
  slug: string;
  title: string;
  excerpt: string;
  category: NewsCategory;
  date: string;
  image: string;
  body: string[];
  /** true per le news scritte in automatico dall'IA (scripts/generate-news.mjs). */
  auto?: boolean;
};

// News scritte a mano (facoltative): aggiungile qui dentro, le automatiche restano separate.
const manualNews: NewsItem[] = [];

// News generate in automatico (src/data/news.generated.json): cronaca, anteprima, "il punto".
const autoNewsImages: Record<string, string> = { cronaca: news1, anteprima: news4, punto: news3 };
type GeneratedNews = {
  slug: string;
  kind: string;
  title: string;
  excerpt: string;
  category: NewsCategory;
  date: string;
  body: string[];
};
const autoNews: NewsItem[] = (generatedNews.items as GeneratedNews[]).map((n) => ({
  slug: n.slug,
  title: n.title,
  excerpt: n.excerpt,
  category: n.category,
  date: n.date,
  body: n.body,
  image: autoNewsImages[n.kind] ?? news1,
  auto: true,
}));

/** Tutte le news (automatiche + manuali), dalla più recente. */
export const news: NewsItem[] = [...autoNews, ...manualNews].sort((a, b) => b.date.localeCompare(a.date));

export type Role = string;

export type Player = {
  number: number;
  firstName: string;
  lastName: string;
  role: Role;
  /** Es. "183 cm"; vuoto se non indicato. */
  height: string;
  /** Anno di nascita; null se non indicato. */
  born: number | null;
  /** URL della foto (da public/giocatori) oppure il logo se manca. */
  photo: string;
  bio: string;
  stats: { label: string; value: string }[];
};


export const staff = [
  { role: "Capo allenatore", name: "Giacomo Benedetto" },
  { role: "Vice allenatore", name: "Aiman Binho" },
  { role: "Dirigente accompagnatore", name: "Simone Landi" },
  { role: "Intervistatore", name: "Riccardo Fumagalli" },
];

//export type TeamKey = "prima" | "u19" | "u17" | "minibasket";
export type TeamKey = "prima";
/*export const TEAMS: { key: TeamKey; label: string }[] = [
  { key: "prima", label: "Prima Squadra" },
  { key: "u19", label: "Under 19" },
  { key: "u17", label: "Under 17" },
  { key: "minibasket", label: "Minibasket" },
];*/
export const TEAMS: { key: TeamKey; label: string }[] = [
  { key: "prima", label: "DR4" },
];

const itNumber = (n: number, digits = 1) => n.toFixed(digits).replace(".", ",");

type GeneratedPlayer = {
  number: number;
  firstName: string;
  lastName: string;
  role: string;
  height: string;
  born: number | null;
  photo: string;
  bio: string;
};

// I giocatori arrivano dal foglio «Giocatori» di data/risultati.xlsx.
export const players: Player[] = (generated.players as GeneratedPlayer[]).map((p) => {
  const { average, starts } = playerSeasonStats(p.number);
  return {
    ...p,
    photo: p.photo || logo,
    stats: [
      { label: "Media punti", value: average === null ? "-" : itNumber(average) },
      { label: "Volte in quintetto", value: String(starts) },
    ],
  };
});

export const media = [
  { title: "Gli highlights della stagione", kind: "Highlights", image: news4 },
  { title: "La festa a fine partita", kind: "Foto", image: news1 },
  { title: "Il nostro pubblico", kind: "Foto", image: news3 },
  { title: "Allenamento Under 17", kind: "Foto", image: news2 },
  { title: "Il Palazzetto si accende", kind: "Highlights", image: hero },
];

/*export const sponsors = [
  "Brianza Motori",
  "Forno Ornaghi",
  "Edil Ronco",
  "Studio Meda",
  "Caffè Centrale",
  "Ottica Villa",
];*/

export const youthTeams = [
  {
    key: "u19" as TeamKey,
    name: "Under 19",
    ages: "Nati 2008 - 2009",
    training: "Lunedì, mercoledì e venerdì · 19:00 - 20:30",
    text: "L'ultimo passo prima della Prima Squadra: intensità, tattica e responsabilità.",
  },
  {
    key: "u17" as TeamKey,
    name: "Under 17",
    ages: "Nati 2010 - 2011",
    training: "Martedì, giovedì e venerdì · 17:30 - 19:00",
    text: "Si consolida la tecnica individuale e si impara a competere come squadra.",
  },
  {
    key: "minibasket" as TeamKey,
    name: "Minibasket",
    ages: "Dai 5 agli 11 anni",
    training: "Martedì e giovedì · 16:45 - 17:45",
    text: "Gioco, divertimento e primi fondamentali: qui nasce la passione per il basket.",
  },
];
