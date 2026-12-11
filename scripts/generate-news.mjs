// Genera in automatico le news della Prima Squadra con l'IA, partendo SOLO dai dati ufficiali:
//  - risultati, calendario e classifica FIP  (src/data/fip-snapshot.json)
//  - quintetti e punti dei giocatori          (src/data/matches.generated.json, dal foglio Excel)
// Le notizie vengono salvate in src/data/news.generated.json.
//
// Quando scrive qualcosa:
//  - CRONACA: dopo ogni partita giocata (aspetta il tabellino dell'Excel fino a ~30 ore).
//  - ANTEPRIMA: nelle ~72 ore prima della prossima partita.
//  - IL PUNTO (classifica, miglior marcatore, ultimi risultati): se sono passati almeno 3 giorni
//    dall'ultima notizia automatica.
// Quale IA usa (in ordine, la prima disponibile) — tutte le opzioni gratuite non richiedono carte di credito:
//  1. ANTHROPIC_API_KEY            -> Claude (a pagamento, facoltativo)
//  2. AI_API_KEY + AI_BASE_URL     -> qualsiasi servizio compatibile OpenAI (es. Google Gemini gratis, Groq, OpenRouter)
//  3. MODEL_TOKEN / GITHUB_TOKEN   -> GitHub Models (GRATIS, usa il tuo account GitHub; in Actions basta "models: read")
// Senza nessuna di queste non fa nulla.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const read = (p, fallback) => {
  const f = resolve(root, p);
  return existsSync(f) ? JSON.parse(readFileSync(f, "utf8")) : fallback;
};

const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;
const AI_KEY = process.env.AI_API_KEY;
const GH_TOKEN = process.env.MODEL_TOKEN || process.env.GITHUB_TOKEN;
const FORCE_PUNTO = process.env.NEWS_FORCE_PUNTO === "true";
const NEWS_PATH = resolve(root, "src/data/news.generated.json");
const MAX_PER_RUN = 3;
const HOUR = 3_600_000;

/** Modello adatto al servizio, se non indicato (AI_MODEL / NEWS_MODEL). */
function defaultModelFor(base) {
  if (/api\.cloudflare\.com/i.test(base)) return "@cf/mistralai/mistral-small-3.1-24b-instruct";
  if (/mistral\.ai/i.test(base)) return "mistral-small-latest";
  if (/groq\.com/i.test(base)) return "llama-3.3-70b-versatile";
  if (/generativelanguage\.googleapis/i.test(base)) return "gemini-flash-latest";
  if (/openrouter\.ai/i.test(base)) return "meta-llama/llama-3.3-70b-instruct:free";
  return "gpt-4.1";
}

/** Sceglie il servizio di IA in base a quali chiavi sono disponibili. */
function pickProvider() {
  if (ANTHROPIC_KEY) {
    return {
      name: "Claude",
      type: "anthropic",
      base: process.env.ANTHROPIC_BASE_URL ?? "https://api.anthropic.com",
      key: ANTHROPIC_KEY,
      model: process.env.NEWS_MODEL ?? "claude-sonnet-5-5",
    };
  }
  if (AI_KEY && process.env.AI_BASE_URL) {
    const base = process.env.AI_BASE_URL.replace(/\/+$/, "");
    return {
      name: "servizio compatibile OpenAI",
      type: "openai",
      base,
      key: AI_KEY,
      model: process.env.NEWS_MODEL || process.env.AI_MODEL || defaultModelFor(base),
    };
  }
  if (GH_TOKEN) {
    return {
      name: "GitHub Models",
      type: "openai",
      base: (process.env.GITHUB_MODELS_URL ?? "https://models.github.ai/inference").replace(/\/+$/, ""),
      key: GH_TOKEN,
      model: process.env.NEWS_MODEL ?? "openai/gpt-4.1",
      headers: { accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" },
      hint: "Se vedi un errore 403: il token non ha il permesso «Models: read». Crea un token personale (fine-grained, permesso Models: Read-only) e salvalo come secret MODEL_TOKEN.",
    };
  }
  return null;
}

const provider = pickProvider();
if (!provider) {
  console.log("[generate-news] Nessuna IA configurata (ANTHROPIC_API_KEY, AI_API_KEY o GITHUB_TOKEN): nessuna news generata.");
  process.exit(0);
}
console.log(`[generate-news] Uso: ${provider.name} (${provider.model})`);

const snapshot = read("src/data/fip-snapshot.json", null);
const excel = read("src/data/matches.generated.json", { players: [], lineups: {} });
const store = read("src/data/news.generated.json", { items: [] });
if (!snapshot?.matches?.length) {
  console.log("[generate-news] Nessun dato FIP: niente da scrivere.");
  process.exit(0);
}

const isClub = (name) => /ornago/i.test(name);
const now = process.env.NEWS_NOW ? Date.parse(process.env.NEWS_NOW) : Date.now();
const fmt = (opts) => new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", ...opts });
const longDate = (iso) => fmt({ weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso));
const timeOf = (iso) => fmt({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(iso));
const todayRome = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date(now));

const matches = snapshot.matches;
const played = (m) => m.homeScore !== null && m.awayScore !== null;
const playersByNumber = new Map(excel.players.map((p) => [p.number, `${p.firstName} ${p.lastName}`.trim()]));
const nameOf = (n) => playersByNumber.get(n) ?? `maglia ${n}`;

// ---------- fatti da dare all'IA ----------
const legLabel = (m) => `${m.round}ª giornata di ${m.leg}`;
const opponentOf = (m) => (isClub(m.home) ? m.away : m.home);

function matchFacts(m) {
  const ours = isClub(m.home) ? m.homeScore : m.awayScore;
  const theirs = isClub(m.home) ? m.awayScore : m.homeScore;
  return {
    giornata: legLabel(m),
    data: m.date ? longDate(m.date) : "data da definire",
    ora: m.date ? timeOf(m.date) : null,
    squadra_di_casa: m.home,
    squadra_ospite: m.away,
    punteggio_casa: m.homeScore,
    punteggio_ospite: m.awayScore,
    campo: m.venue || null,
    giocata_in_casa: isClub(m.home),
    ...(played(m)
      ? { esito_per_Ornago: ours > theirs ? "vittoria" : "sconfitta", scarto_punti: Math.abs(ours - theirs) }
      : {}),
  };
}

function seasonRecord() {
  const done = matches.filter(played);
  let won = 0;
  let pf = 0;
  let pa = 0;
  for (const m of done) {
    const ours = isClub(m.home) ? m.homeScore : m.awayScore;
    const theirs = isClub(m.home) ? m.awayScore : m.homeScore;
    if (ours > theirs) won += 1;
    pf += ours;
    pa += theirs;
  }
  return { partite_giocate: done.length, vittorie: won, sconfitte: done.length - won, punti_fatti: pf, punti_subiti: pa };
}

const standingRow = (r) => ({
  posizione: r.pos,
  squadra: r.team,
  punti: r.points,
  giocate: r.played,
  vinte: r.won,
  perse: r.lost,
  punti_fatti: r.pf,
  punti_subiti: r.pa,
});

function standingsAround(extraTeam) {
  const st = snapshot.standings;
  const me = st.findIndex((r) => isClub(r.team));
  const picks = new Set();
  if (me >= 0) [me - 1, me, me + 1].forEach((i) => i >= 0 && i < st.length && picks.add(i));
  if (extraTeam) {
    const i = st.findIndex((r) => r.team === extraTeam);
    if (i >= 0) picks.add(i);
  }
  [0, 1, 2].forEach((i) => i < st.length && picks.add(i));
  return [...picks].sort((a, b) => a - b).map((i) => standingRow(st[i]));
}

/** La classifica FIP a volte è in ritardo rispetto ai risultati: in quel caso non la commentiamo. */
function classificaFacts(rows) {
  const me = snapshot.standings.find((r) => isClub(r.team));
  const done = matches.filter(played).length;
  if (me && me.played !== done) {
    return {
      nota_classifica: "La classifica ufficiale non è ancora aggiornata con l'ultima partita: NON parlare di classifica, punti in classifica o posizioni.",
    };
  }
  return { classifica_attuale: rows };
}

function lineupFacts(m) {
  const l = excel.lineups?.[m.id];
  if (!l || l.length === 0) return null;
  const rows = l.map((e) => ({ nome: nameOf(e.number), titolare: e.starter, punti: e.points }));
  const scorers = rows.filter((r) => r.punti !== null);
  const best = scorers.length ? Math.max(...scorers.map((r) => r.punti)) : null;
  return {
    quintetto_base: rows.filter((r) => r.titolare).map(({ nome, punti }) => ({ nome, punti })),
    altri_convocati: rows.filter((r) => !r.titolare).map(({ nome, punti }) => ({ nome, punti: punti ?? "non entrato" })),
    miglior_marcatore: best === null ? null : scorers.filter((r) => r.punti === best).map(({ nome, punti }) => ({ nome, punti })),
  };
}

function nextMatchFacts() {
  const next = matches.find((m) => m.date && !played(m) && new Date(m.date).getTime() > now);
  return next ? matchFacts(next) : null;
}

function topScorers() {
  const totals = new Map();
  for (const entries of Object.values(excel.lineups ?? {})) {
    for (const e of entries) {
      if (e.points === null) continue;
      const t = totals.get(e.number) ?? { punti: 0, partite: 0 };
      t.punti += e.points;
      t.partite += 1;
      totals.set(e.number, t);
    }
  }
  return [...totals.entries()]
    .map(([n, t]) => ({
      nome: nameOf(n),
      punti_totali: t.punti,
      partite_giocate: t.partite,
      media_punti: (t.punti / t.partite).toFixed(1).replace(".", ","),
    }))
    .sort((a, b) => b.punti_totali - a.punti_totali)
    .slice(0, 5);
}

// ---------- cosa scrivere ----------
const items = store.items;
// Notizie eliminate a mano (workflow "Elimina una news"): non vanno riscritte.
const blocked = new Set(read("src/data/news.blocked.json", { refs: [] }).refs ?? []);
const has = (id) => blocked.has(id) || items.some((i) => i.ref === id);
const plan = [];

for (const m of matches) {
  if (!played(m) || !m.date) continue;
  const ageH = (now - new Date(m.date).getTime()) / HOUR;
  if (ageH < 3 || ageH > 7 * 24 || has(`cronaca-${m.id}`)) continue;
  const lineup = lineupFacts(m);
  if (!lineup && ageH < 30) {
    console.log(`[generate-news] ${m.id}: aspetto il tabellino dall'Excel (fino a 30 ore dalla partita).`);
    continue;
  }
  plan.push({
    ref: `cronaca-${m.id}`,
    kind: "cronaca",
    facts: {
      tipo: "cronaca della partita appena giocata",
      partita: matchFacts(m),
      bilancio_stagione: seasonRecord(),
      ...classificaFacts(standingsAround(opponentOf(m))),
      tabellino_giocatori: lineup,
      prossima_partita: nextMatchFacts(),
    },
  });
}

const next = matches.find((m) => m.date && !played(m) && new Date(m.date).getTime() > now);
if (next) {
  const hoursTo = (new Date(next.date).getTime() - now) / HOUR;
  if (hoursTo > 1 && hoursTo <= 72 && !has(`anteprima-${next.id}`)) {
    const opponent = opponentOf(next);
    const previous = matches.find((m) => m.id !== next.id && played(m) && opponentOf(m) === opponent);
    plan.push({
      ref: `anteprima-${next.id}`,
      kind: "anteprima",
      facts: {
        tipo: "anteprima della prossima partita",
        partita: matchFacts(next),
        ore_alla_partita: Math.round(hoursTo),
        ...classificaFacts(standingsAround(opponent)),
        bilancio_stagione: seasonRecord(),
        ultimi_risultati: matches.filter(played).slice(-3).map(matchFacts),
        sfida_precedente_con_lo_stesso_avversario: previous ? matchFacts(previous) : null,
      },
    });
  }
}

const lastAutoDate = items.map((i) => i.date).sort().at(-1);
const daysSince = lastAutoDate ? (now - new Date(`${lastAutoDate}T12:00:00Z`).getTime()) / (24 * HOUR) : Infinity;
if (plan.length === 0 && matches.filter(played).length >= 3 && (daysSince >= 3 || FORCE_PUNTO)) {
  const scorers = topScorers();
  plan.push({
    ref: `punto-${todayRome}`,
    kind: "punto",
    facts: {
      tipo: "il punto sulla stagione: classifica, miglior marcatore e ultimi risultati",
      bilancio_stagione: seasonRecord(),
      ...classificaFacts(
        snapshot.standings.slice(0, 5).map(standingRow).concat(
          snapshot.standings.slice(5).filter((r) => isClub(r.team)).map(standingRow),
        ),
      ),
      ultimi_risultati: matches.filter(played).slice(-3).map(matchFacts),
      migliori_marcatori_stagione: scorers.length ? scorers : null,
      prossima_partita: nextMatchFacts(),
    },
  });
}

if (plan.length === 0) {
  console.log("[generate-news] Niente di nuovo da scrivere.");
  process.exit(0);
}

// ---------- chiamata a Claude ----------
const SYSTEM = `Sei l'addetto stampa della Pallacanestro Nino Ronco Ornago, squadra di basket del campionato di Divisione Regionale 4 (DR4), Lombardia. Scrivi per il sito ufficiale del club, in italiano.

REGOLE OBBLIGATORIE
- Usa SOLO i fatti presenti nei dati JSON che ti vengono forniti. Non inventare nulla.
- Non inventare citazioni, dichiarazioni, infortuni, andamento per quarti, azioni di gioco, pubblico, emozioni attribuite a persone precise.
- Usa solo i nomi di giocatori presenti nei dati. Se i dati non contengono i giocatori, non nominarne.
- Ogni numero che scrivi (punteggi, punti, posizioni, date, giornate) deve comparire nei dati. Puoi usare solo lo scarto già indicato.
- Scrivi i nomi delle squadre con le maiuscole normali (es. "Basket Inzago", non "BASKET INZAGO"). La squadra del club si chiama "Nino Ronco Ornago" (nei dati può comparire "STARCH NINO RONCO ORNAGO").
- Se la classifica mostra più squadre a pari punti, non dire che qualcuno è "da solo" in testa.
- Tono: giornalistico, caldo e sobrio, da sito di club. Niente emoji, niente hashtag, niente esclamazioni eccessive.
- Titolo massimo 90 caratteri. Sommario di una sola frase (max 170 caratteri). Corpo: 3 o 4 paragrafi di 35-80 parole ciascuno.
- Non parlare di salvezza, retrocessione, playoff, promozione, obiettivi o ambizioni della stagione: non sono nei dati (non sai come è strutturato il campionato).
- Non descrivere spostamenti in classifica (sale, scala, scivola, balza): non conosci la posizione precedente. Indica al massimo la posizione e i punti attuali, se presenti nei dati.
- Non scrivere "consecutive", "di fila", "serie" o "filotto": non conosci le serie. Non scrivere rimonte, sorpassi, "primo tempo" o "quarti": non hai dati sull'andamento della partita.
- Non attribuire importanza alle partite ("decisiva", "fondamentale", "scontro diretto") e non fare pronostici.
- Se un dato manca, semplicemente non scriverne.`;

const TOOL = {
  name: "pubblica_news",
  description: "Pubblica la notizia sul sito del club.",
  input_schema: {
    type: "object",
    properties: {
      title: { type: "string", description: "Titolo, massimo 90 caratteri" },
      excerpt: { type: "string", description: "Sommario di una frase" },
      body: { type: "array", items: { type: "string" }, minItems: 3, maxItems: 4, description: "Paragrafi dell'articolo" },
    },
    required: ["title", "excerpt", "body"],
  },
};

const JSON_HINT =
  '\n\nRispondi SOLO con un oggetto JSON valido, senza altro testo, di questa forma: {"title": "...", "excerpt": "...", "body": ["paragrafo 1", "paragrafo 2", "paragrafo 3"]}';

const snippet = (text) => String(text).replace(/\s+/g, " ").trim().slice(0, 200);

/** Estrae l'oggetto JSON da un testo (anche se avvolto in ```json ... ```). */
function parseJsonText(text) {
  const cleaned = String(text).replace(/^\s*```(?:json)?/i, "").replace(/```\s*$/, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const m = /\{[\s\S]*\}/.exec(cleaned);
    if (m) return JSON.parse(m[0]);
    throw new Error(`risposta non in formato JSON (inizio: «${snippet(text)}»)`);
  }
}

/** mode: "tools" = risposta strutturata via funzione; "json" = JSON nel testo con response_format; "plain" = JSON nel testo, senza opzioni speciali. */
async function callModel(content, mode) {
  if (provider.type === "anthropic") {
    const res = await fetch(`${provider.base}/v1/messages`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": provider.key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({
        model: provider.model,
        max_tokens: 1500,
        system: SYSTEM,
        messages: [{ role: "user", content }],
        tools: [TOOL],
        tool_choice: { type: "tool", name: TOOL.name },
      }),
      signal: AbortSignal.timeout(90_000),
    });
    return { res, extract: (data) => data.content?.find((b) => b.type === "tool_use")?.input };
  }
  const body = {
    model: provider.model,
    max_tokens: 4096, // margine per i modelli che "ragionano" prima di rispondere
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: mode === "tools" ? content : content + JSON_HINT },
    ],
    ...(mode === "json"
      ? { response_format: { type: "json_object" } }
      : mode === "plain"
        ? {}
        : {
          tools: [{ type: "function", function: { name: TOOL.name, description: TOOL.description, parameters: TOOL.input_schema } }],
          tool_choice: { type: "function", function: { name: TOOL.name } },
        }),
  };
  const res = await fetch(`${provider.base}/chat/completions`, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: `Bearer ${provider.key}`, ...provider.headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(90_000),
  });
  return {
    res,
    extract: (data) => {
      const msg = data.choices?.[0]?.message;
      const args = msg?.tool_calls?.[0]?.function?.arguments;
      if (args) return typeof args === "string" ? parseJsonText(args) : args;
      if (msg?.content) return parseJsonText(msg.content);
      return undefined;
    },
  };
}

async function askModel(facts, feedback) {
  const content =
    `Scrivi la notizia (${facts.tipo}) usando solo questi dati:\n\n${JSON.stringify(facts, null, 2)}` +
    (feedback ? `\n\nATTENZIONE: la versione precedente conteneva errori (${feedback}). Riscrivi correggendoli: usa solo numeri e punteggi presenti nei dati.` : "");
  let mode = "tools";
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const { res, extract } = await callModel(content, mode);
      if (res.status === 429) {
        const wait = Math.min(Number(res.headers.get("retry-after")) || 15 * attempt, 60);
        await new Promise((r) => setTimeout(r, wait * 1000));
        throw new Error("troppe richieste (limite gratuito), riprovo");
      }
      const raw = await res.text();
      if (res.status >= 500) throw new Error(`risposta ${res.status}`);
      if (!res.ok) {
        throw new Error(`errore IA ${res.status}: ${snippet(raw)}${res.status === 403 && provider.hint ? ` — ${provider.hint}` : ""}`);
      }
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(`risposta non valida dal servizio (stato ${res.status}, ${res.headers.get("content-type") ?? "tipo sconosciuto"}, inizio: «${snippet(raw)}»)`);
      }
      const article = extract(data);
      if (!article) throw new Error(`risposta senza notizia (inizio: «${snippet(raw)}»)`);
      return article;
    } catch (error) {
      // Errori che non si risolvono riprovando (chiave, piano, permessi, modello): ci si ferma subito.
      // Un 400/422 invece spesso vuol dire "formato strutturato non gestito": si passa alla risposta in testo.
      if (attempt === 3 || /errore IA (401|402|403|404)/.test(error.message)) throw error;
      console.warn(`[generate-news] tentativo ${attempt} non riuscito (${error.message}). Riprovo in modo diverso.`);
      if (provider.type === "openai") mode = mode === "tools" ? "json" : "plain"; // se la risposta strutturata non va, chiedo solo JSON
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}

const numbersIn = (text) => new Set(String(text).match(/\d+/g) ?? []);

// Chiavi con nomi propri (squadre, giocatori): le cifre lì dentro non contano come "dati numerici".
const NAME_KEYS = new Set(["squadra", "squadra_di_casa", "squadra_ospite", "nome"]);

function collectFacts(value, key, out) {
  if (typeof value === "number") out.numbers.add(String(value));
  else if (typeof value === "string") {
    if (NAME_KEYS.has(key)) {
      // "PALL. BERNAREGGIO 99" -> si può scrivere "Bernareggio 99"
      const m = /([\p{L}]+)\s+(\d+)\s*$/u.exec(value);
      if (m) out.nameNumbers.push(new RegExp(`${m[1]}\\s*${m[2]}`, "gi"));
    } else for (const n of numbersIn(value)) out.numbers.add(n);
  } else if (Array.isArray(value)) value.forEach((v) => collectFacts(v, key, out));
  else if (value && typeof value === "object") {
    if (typeof value.punteggio_casa === "number" && typeof value.punteggio_ospite === "number") {
      out.pairs.add(`${value.punteggio_casa}-${value.punteggio_ospite}`);
      out.pairs.add(`${value.punteggio_ospite}-${value.punteggio_casa}`);
    }
    for (const [k, v] of Object.entries(value)) collectFacts(v, k, out);
  }
}

const BANNED =
  /salvezza|retrocess|play-?off|promozion|consecutiv|di fila|filotto|striscia|rivelazione|favorit|rimonta|rimont|ribalt|sorpass|intervallo|\b(primo|secondo|terzo|ultimo) (tempo|quarto)\b|\b(sal[ei]|risal[ei]|scal[ai]|balz[ai]|scivol[ai])\b|scontro diretto|decisiv|fondamental/i;
const WORDS = {
  due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10, undici: 11, dodici: 12,
  tredici: 13, quattordici: 14, quindici: 15, sedici: 16, diciassette: 17, diciotto: 18, diciannove: 19, venti: 20,
  trenta: 30, quaranta: 40, cinquanta: 50, sessanta: 60, settanta: 70, ottanta: 80, novanta: 90, cento: 100,
};
const WORD_STAT = new RegExp(
  `\\b(${Object.keys(WORDS).join("|")})\\s+(punti|vittorie|sconfitte|partite|gare|giornate|lunghezze|canestri|posizioni|successi)\\b`,
  "gi",
);

function checkArticle(article, facts) {
  const problems = [];
  if (typeof article?.title !== "string" || typeof article?.excerpt !== "string" || !Array.isArray(article?.body)) {
    return ["formato non valido"];
  }
  if (article.body.length < 2 || article.body.some((p) => typeof p !== "string" || p.trim() === "")) problems.push("corpo vuoto");
  if (article.title.length > 110) problems.push("titolo troppo lungo");

  const known = { numbers: new Set(), nameNumbers: [], pairs: new Set() };
  collectFacts(facts, "", known);
  let text = [article.title, article.excerpt, ...article.body].join(" \n ");
  for (const re of known.nameNumbers) text = text.replace(re, " ");

  // Frasi che inventano contesto (salvezza, serie, rimonte...) o movimenti in classifica
  const banned = text.match(BANNED);
  if (banned) problems.push(`frase non supportata dai dati: «${banned[0]}»`);
  // Numeri scritti a parole davanti a una statistica ("quattro punti", "tre vittorie")
  for (const m of text.matchAll(WORD_STAT)) {
    if (!known.numbers.has(String(WORDS[m[1].toLowerCase()]))) problems.push(`numero a parole non presente nei dati: «${m[0]}»`);
  }

  const bad = [...numbersIn(text)].filter((n) => !known.numbers.has(n));
  if (bad.length) problems.push(`numeri non presenti nei dati: ${bad.join(", ")}`);

  for (const m of text.matchAll(/(\d+)\s*[-–]\s*(\d+)/g)) {
    if (!known.pairs.has(`${m[1]}-${m[2]}`)) problems.push(`punteggio non presente nei dati: ${m[1]}-${m[2]}`);
  }
  return problems;
}

const slugify = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70)
    .replace(/-+$/, "");

let added = 0;
for (const job of plan.slice(0, MAX_PER_RUN)) {
  try {
    let article = await askModel(job.facts);
    let problems = checkArticle(article, job.facts);
    if (problems.length) {
      console.warn(`[generate-news] ${job.ref}: prima versione scartata (${problems.join("; ")}). Riprovo.`);
      article = await askModel(job.facts, problems.join("; "));
      problems = checkArticle(article, job.facts);
    }
    if (problems.length) {
      console.warn(`[generate-news] ${job.ref}: NON pubblicata (${problems.join("; ")}).`);
      continue;
    }
    // Se la stessa notizia esiste già (es. "Il punto" rigenerato lo stesso giorno) la sostituisco: niente doppioni.
    for (let k = items.length - 1; k >= 0; k--) if (items[k].ref === job.ref) items.splice(k, 1);
    let slug = slugify(article.title) || job.ref;
    if (items.some((i) => i.slug === slug)) slug = `${slug}-${job.ref}`;
    items.unshift({
      slug,
      ref: job.ref,
      kind: job.kind,
      title: article.title.trim(),
      excerpt: article.excerpt.trim(),
      category: "DR4",
      date: todayRome,
      body: article.body.map((p) => p.trim()),
      auto: true,
    });
    added += 1;
    console.log(`[generate-news] Creata: ${job.ref} → «${article.title.trim()}»`);
  } catch (error) {
    console.warn(`[generate-news] ${job.ref}: errore (${error.message}). Riproverò al prossimo giro.`);
  }
}

if (added > 0) {
  writeFileSync(NEWS_PATH, `${JSON.stringify({ items: items.slice(0, 80) }, null, 2)}\n`);
  console.log(`[generate-news] Salvate ${added} nuove notizie.`);
}
