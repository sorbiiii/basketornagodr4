// Elimina una news automatica da src/data/news.generated.json.
// La news eliminata viene messa nell'elenco src/data/news.blocked.json, così l'IA non la riscrive.
// Si usa dal workflow "Elimina una news" (GitHub → Actions), con la variabile NEWS_QUERY:
//   - l'indirizzo della news (es. https://tuosito.it/news/nome-della-news)
//   - oppure la parte finale dell'indirizzo ("slug")
//   - oppure una parte del titolo.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const NEWS_PATH = resolve(root, "src/data/news.generated.json");
const BLOCKED_PATH = resolve(root, "src/data/news.blocked.json");

const fail = (msg) => {
  console.error(`\n${msg}\n`);
  process.exit(1);
};
const norm = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const query = (process.env.NEWS_QUERY ?? "").trim();
if (!query) fail("Non hai indicato quale news eliminare.");

const store = existsSync(NEWS_PATH) ? JSON.parse(readFileSync(NEWS_PATH, "utf8")) : { items: [] };
const items = store.items ?? [];
const blocked = existsSync(BLOCKED_PATH) ? JSON.parse(readFileSync(BLOCKED_PATH, "utf8")) : { refs: [] };

const list = (rows) => rows.map((i) => `  - ${i.title}  (${i.date})\n    indirizzo: /news/${i.slug}`).join("\n");

if (items.length === 0) fail("Non ci sono news automatiche da eliminare.");

// 1) indirizzo o "slug" esatto
let slug = query;
const fromUrl = /\/news\/([^/?#\s]+)/.exec(query);
if (fromUrl) slug = fromUrl[1];
try {
  slug = decodeURIComponent(slug);
} catch {
  /* resta com'è */
}
let matches = items.filter((i) => i.slug === slug);

// 2) altrimenti una parte del titolo
if (matches.length === 0 && norm(query).length >= 4) {
  const q = norm(query);
  matches = items.filter((i) => norm(i.title).includes(q));
}

if (matches.length === 0) fail(`Nessuna news corrisponde a «${query}». Le news automatiche presenti sono:\n${list(items)}`);
if (matches.length > 1) {
  fail(
    `«${query}» corrisponde a ${matches.length} news. Ripeti indicando l'indirizzo (slug) di quella giusta:\n${list(matches)}`,
  );
}

const [target] = matches;
const remaining = items.filter((i) => i !== target);

// Evito che venga riscritta (tranne "Il punto", che dipende dalla data e non ha bisogno del blocco).
const sameRefLeft = remaining.some((i) => i.ref === target.ref);
if (target.kind !== "punto" && target.ref && !sameRefLeft && !blocked.refs.includes(target.ref)) {
  blocked.refs.push(target.ref);
}

writeFileSync(NEWS_PATH, `${JSON.stringify({ ...store, items: remaining }, null, 2)}\n`);
writeFileSync(BLOCKED_PATH, `${JSON.stringify(blocked, null, 2)}\n`);
console.log(`Eliminata: «${target.title}» (/news/${target.slug})`);
console.log(`News rimaste: ${remaining.length}.`);
