// Legge data/risultati.xlsx (giocatori, convocati, quintetti e punti) e genera
// src/data/matches.generated.json. Risultati e calendario arrivano da FIP (fetch-fip.mjs).
// Nessuna dipendenza esterna: usa solo moduli integrati di Node.
// Viene eseguito automaticamente prima di "vite build" / "vite dev".
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { inflateRawSync } from "node:zlib";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const XLSX_PATH = resolve(root, "data/risultati.xlsx");
const OUT_PATH = resolve(root, "src/data/matches.generated.json");

const warnings = [];
const warn = (msg) => {
  warnings.push(msg);
  console.warn(`[import-excel] ATTENZIONE: ${msg}`);
};
const fail = (msg) => {
  console.error(`\n[import-excel] ERRORE: ${msg}\n`);
  process.exit(1);
};

// ---------- lettura dello zip (.xlsx) ----------
function readZip(buf) {
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 70000); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error("Il file non è un .xlsx valido (zip non trovato).");
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const files = new Map();
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error("Zip danneggiato.");
    const method = buf.readUInt16LE(p + 10);
    const compSize = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLen);
    const lNameLen = buf.readUInt16LE(localOffset + 26);
    const lExtraLen = buf.readUInt16LE(localOffset + 28);
    const start = localOffset + 30 + lNameLen + lExtraLen;
    const raw = buf.subarray(start, start + compSize);
    files.set(name, () => (method === 0 ? raw : inflateRawSync(raw)).toString("utf8"));
    p += 46 + nameLen + extraLen + commentLen;
  }
  return files;
}

const decode = (s) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, "&");

const attr = (s, name) => {
  const m = new RegExp(`\\b${name}="([^"]*)"`).exec(s);
  return m ? decode(m[1]) : undefined;
};

const colIndex = (letters) => [...letters].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;

function readWorkbook(path) {
  const zip = readZip(readFileSync(path));
  const get = (name) => {
    const f = zip.get(name);
    return f ? f() : null;
  };

  const shared = [];
  const sst = get("xl/sharedStrings.xml");
  if (sst) {
    for (const si of sst.matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)) {
      let text = "";
      for (const t of si[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)) text += decode(t[1]);
      shared.push(text);
    }
  }

  const wbXml = get("xl/workbook.xml");
  const relsXml = get("xl/_rels/workbook.xml.rels");
  if (!wbXml || !relsXml) throw new Error("File .xlsx non riconosciuto.");
  const rels = new Map();
  for (const m of relsXml.matchAll(/<Relationship\b([^>]*)\/?>/g)) {
    rels.set(attr(m[1], "Id"), attr(m[1], "Target"));
  }

  const sheets = {};
  for (const m of wbXml.matchAll(/<sheet\b([^>]*)\/?>/g)) {
    const name = attr(m[1], "name");
    const target = rels.get(attr(m[1], "r:id"));
    if (!name || !target) continue;
    const path = target.startsWith("/") ? target.slice(1) : `xl/${target}`;
    const xml = get(path);
    if (!xml) continue;
    const rows = new Map();
    for (const c of xml.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /^([A-Z]+)(\d+)$/.exec(attr(c[1], "r") ?? "");
      if (!ref || c[2] === undefined) continue;
      const type = attr(c[1], "t");
      let value;
      if (type === "inlineStr") {
        value = [...c[2].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map((t) => decode(t[1])).join("");
      } else {
        const v = /<v>([\s\S]*?)<\/v>/.exec(c[2]);
        if (!v) continue;
        if (type === "s") value = shared[Number(v[1])] ?? "";
        else if (type === "str" || type === "e") value = decode(v[1]);
        else if (type === "b") value = v[1] === "1";
        else value = Number(v[1]);
      }
      const rowNum = Number(ref[2]);
      if (!rows.has(rowNum)) rows.set(rowNum, {});
      rows.get(rowNum)[colIndex(ref[1])] = value;
    }
    sheets[name] = rows;
  }
  return sheets;
}

// ---------- utilità di conversione ----------
const str = (v) => (v === undefined || v === null ? "" : String(v).trim());
const num = (v) => {
  if (typeof v === "number") return v;
  const s = str(v).replace(",", ".");
  return s !== "" && Number.isFinite(Number(s)) ? Number(s) : null;
};
const isYes = (v) => ["SI", "SÌ", "S", "X", "1", "TRUE", "YES"].includes(str(v).toUpperCase());

/** "A7", "a 7", "R3" -> "a7", "r3" (stesso codice usato dai dati FIP). */
function roundId(v) {
  const m = /^([AR])\s*0?(\d{1,2})$/i.exec(str(v));
  return m ? `${m[1].toLowerCase()}${Number(m[2])}` : null;
}

// ---------- main ----------
if (!existsSync(XLSX_PATH)) {
  console.log("[import-excel] data/risultati.xlsx non trovato: uso i dati già presenti.");
  process.exit(0);
}

let sheets;
try {
  sheets = readWorkbook(XLSX_PATH);
} catch (e) {
  fail(`Non riesco a leggere data/risultati.xlsx: ${e.message}`);
}
for (const name of ["Giocatori", "Convocati"]) {
  if (!sheets[name]) fail(`Nel file Excel manca il foglio «${name}». Non rinominare i fogli.`);
}

const sorted = (rows) => [...rows.entries()].filter(([r]) => r > 1).sort((a, b) => a[0] - b[0]).map(([, c]) => c);

// Giocatori (l'ordine delle righe è l'ordine sul sito)
const players = [];
const knownNumbers = new Set();
for (const c of sorted(sheets["Giocatori"])) {
  const number = num(c[0]);
  if (number === null) {
    if (c[1] !== undefined || c[2] !== undefined) warn("Foglio Giocatori: una riga ha nome ma non il numero di maglia. Riga ignorata.");
    continue;
  }
  if (knownNumbers.has(number)) {
    warn(`Foglio Giocatori: la maglia ${number} è inserita due volte. Uso la prima.`);
    continue;
  }
  knownNumbers.add(number);

  const firstName = str(c[1]);
  const lastName = str(c[2]);
  if (!firstName && !lastName) warn(`Giocatore con maglia ${number}: nome e cognome vuoti.`);

  const h = num(c[4]);
  const height = h !== null ? `${h} cm` : str(c[4]);
  const born = num(c[5]);

  // Foto: solo il nome del file (niente percorsi), da public/giocatori/
  const file = str(c[6]).split(/[\\/]/).pop() ?? "";
  let photo = "";
  if (file) {
    if (!/^[A-Za-z0-9._-]+$/.test(file)) {
      warn(`Giocatore ${number}: il nome della foto «${file}» contiene spazi o caratteri speciali. Uso il logo al posto della foto.`);
    } else if (!existsSync(resolve(root, "public/giocatori", file))) {
      warn(`Giocatore ${number}: la foto «${file}» non è nella cartella public/giocatori. Uso il logo al posto della foto.`);
    } else {
      photo = `/giocatori/${file}`;
    }
  }

  players.push({ number, firstName, lastName, role: str(c[3]), height, born, photo, bio: str(c[7]) });
}

// Convocati: una riga per giocatore e per giornata (A1..A11 = andata, R1..R11 = ritorno)
const lineups = {};
for (const c of sorted(sheets["Convocati"])) {
  if (str(c[0]) === "" && str(c[2]) === "") continue;
  const id = roundId(c[0]);
  const number = num(c[2]);
  if (!id) {
    warn(`Convocati: giornata «${str(c[0])}» non valida (usa A1…A11 oppure R1…R11). Riga ignorata.`);
    continue;
  }
  if (number === null || !knownNumbers.has(number)) {
    warn(`Giornata ${id.toUpperCase()}: maglia ${number ?? "?"} non presente nel foglio Giocatori. Riga ignorata.`);
    continue;
  }
  lineups[id] ??= [];
  if (lineups[id].some((l) => l.number === number)) {
    warn(`Giornata ${id.toUpperCase()}: maglia ${number} inserita due volte. Uso la prima.`);
    continue;
  }
  lineups[id].push({ number, starter: isYes(c[4]), points: num(c[5]) });
}

// Quarti (foglio facoltativo): una riga per partita, punti di Casa e Ospite in ogni quarto
const quarters = {};
const quarterPoints = (v, label) => {
  if (str(v) === "") return null;
  const n = num(v);
  if (n === null || !Number.isInteger(n) || n < 0) {
    warn(`${label}: «${str(v)}» non è un numero di punti valido. Cella ignorata.`);
    return null;
  }
  return n;
};
if (sheets["Quarti"]) {
  for (const c of sorted(sheets["Quarti"])) {
    if (str(c[0]) === "") continue;
    const id = roundId(c[0]);
    if (!id) {
      warn(`Quarti: giornata «${str(c[0])}» non valida (usa A1…A11 oppure R1…R11). Riga ignorata.`);
      continue;
    }
    const label = `Quarti, giornata ${id.toUpperCase()}`;
    const home = [2, 4, 6, 8].map((i, q) => quarterPoints(c[i], `${label} Q${q + 1} Casa`));
    const away = [3, 5, 7, 9].map((i, q) => quarterPoints(c[i], `${label} Q${q + 1} Ospite`));
    // Un quarto conta solo se ci sono entrambi i punteggi.
    for (let q = 0; q < 4; q++) {
      if ((home[q] === null) !== (away[q] === null)) {
        warn(`${label}: Q${q + 1} ha il punteggio di una sola squadra. Quarto ignorato.`);
        home[q] = null;
        away[q] = null;
      }
    }
    if ([...home, ...away].every((v) => v === null)) continue;
    quarters[id] = { home, away };
  }
}

// Controlli di coerenza con il calendario FIP (solo avvisi, non bloccano la build)
let fipMatches = [];
try {
  const snap = JSON.parse(readFileSync(resolve(root, "src/data/fip-snapshot.json"), "utf8"));
  fipMatches = snap.matches ?? [];
} catch {
  /* copia FIP non disponibile: salto i controlli */
}
if (fipMatches.length > 0) {
  for (const [id, lineup] of Object.entries(lineups)) {
    const label = id.toUpperCase();
    const match = fipMatches.find((m) => m.id === id);
    if (!match) {
      warn(`Giornata ${label}: nel calendario FIP non c'è una partita per la squadra (turno di riposo?). I dati restano nel file ma non compaiono sul sito.`);
      continue;
    }
    const starters = lineup.filter((l) => l.starter).length;
    if (starters !== 5) warn(`Giornata ${label}: ci sono ${starters} titolari invece di 5.`);
    if (match.homeScore === null || match.awayScore === null) continue;
    const sum = lineup.reduce((t, l) => t + (l.points ?? 0), 0);
    const ours = /ornago/i.test(match.home) ? match.homeScore : match.awayScore;
    if (sum !== ours) warn(`Giornata ${label}: i punti dei giocatori sono ${sum} ma il punteggio FIP è ${ours}.`);
  }
}

if (fipMatches.length > 0) {
  for (const [id, q] of Object.entries(quarters)) {
    const label = id.toUpperCase();
    const match = fipMatches.find((m) => m.id === id);
    if (!match) {
      warn(`Quarti, giornata ${label}: nel calendario FIP non c'è una partita per la squadra. I dati restano nel file ma non compaiono sul sito.`);
      continue;
    }
    if (match.homeScore === null || match.awayScore === null) continue;
    if ([...q.home, ...q.away].some((v) => v === null)) continue;
    const sum = (a) => a.reduce((t, v) => t + v, 0);
    if (sum(q.home) !== match.homeScore || sum(q.away) !== match.awayScore) {
      warn(
        `Quarti, giornata ${label}: i quarti fanno ${sum(q.home)} - ${sum(q.away)} ma il risultato FIP è ${match.homeScore} - ${match.awayScore} (supplementare o errore di battitura?).`,
      );
    }
  }
}

writeFileSync(OUT_PATH, `${JSON.stringify({ players, lineups, quarters }, null, 2)}\n`);
console.log(
  `[import-excel] OK: ${players.length} giocatori, ${Object.keys(lineups).length} partite con quintetto, ${Object.keys(quarters).length} con i quarti` +
    (warnings.length ? `, ${warnings.length} avvisi.` : "."),
);
