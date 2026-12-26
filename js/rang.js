// Punkte, Pilotenränge und was ein Aufstieg bringt: das Flugbuch (Dezember 2026).
// Jeder Rang ab 2 bringt genau eine Sache (Wunsch 26.12.2026): entweder eine Stufe, einen Modus oder ein Extra,
// oder eine Truhe mit einem zufälligen Schmuckstück: Himmel, Landschaft, Gäste am Himmel, Farbwelt der Zonen, Kreuz-Zeichen, Funken.
// Schmuck ist nur Aussehen und alles lässt sich erspielen. Es gibt keinen Kauf dafür, kein Datum, keine Serie, nichts verfällt.
// Einzige Kleinigkeit: Wer „Werbung entfernen“ gekauft hat, bekommt die Farbwelt Regenbogen sofort statt irgendwann aus einer Truhe.
// Reine Daten und Rechnung ohne Oberfläche, damit tests/rang.test.mjs sie prüfen kann.

/**
 * Ab wie vielen Punkten welcher Rangname gilt; die Namen stehen in i18n/*.json als rank.0 … rank.8.
 * Das sind die Ränge von früher. Seit es mehr Ränge gibt, hat ein Name mehrere Stufen (Hüpfer, Hüpfer II, …).
 */
export const RANK_NAMES = [0, 250, 700, 1500, 3000, 5500, 9000, 14000, 21000];
/**
 * Der Weg: [Punkte, was der Rang bringt], Rang 2 zuerst. Ein Wort ist eine Freischaltung (Stufe, Modus, Extra),
 * 'truhe' eine Truhe mit einem zufälligen Schmuckstück. Freischaltungen liegen bei denselben Punkten wie früher oder
 * darunter, nie später: Wer etwas offen hatte, behält es (Test). Truhen liegen dazwischen, damit es öfter einen Aufstieg gibt.
 */
export const PATH = [
  [120, 'truhe'], [250, 'mittel'], [450, 'truhe'], [700, 'schwer'], [1050, 'truhe'], [1500, 'experte'],
  [2000, 'truhe'], [2500, 'ohnetipps'], [3000, 'zeitflug'], [3700, 'truhe'], [4500, 'truhe'],
  [5500, 'wolkenflug'], [6200, 'truhe'], [7000, 'truhe'], [8000, 'truhe'], [9000, 'expedition'],
  [10200, 'truhe'], [11500, 'truhe'], [12700, 'truhe'], [14000, 'gegenwind'],
  [15500, 'truhe'], [17500, 'truhe'], [19000, 'truhe'], [21000, 'truhe'], [23500, 'truhe'], [26000, 'truhe'],
  [29000, 'truhe'], [32000, 'truhe'], [35500, 'truhe'], [39000, 'truhe'], [43000, 'truhe'], [47000, 'truhe'],
  [52000, 'truhe'], [58000, 'truhe'], [65000, 'truhe'],
];
/** Punktgrenzen der Ränge 1 … 36: bis dahin gibt es genau so viele Truhen wie Schmuckstücke (Test) */
export const RANKS = [0, ...PATH.map((p) => p[0])];
/** Danach alle 9000 Punkte ein weiterer Rang; jeder bringt eine Truhe, solange noch Schmuck fehlt */
export const LEGEND_STEP = 9000;

/** Ab wie vielen Punkten ein Rang erreicht ist */
export const rankXp = (lvl) => (lvl <= RANKS.length ? RANKS[Math.max(1, lvl) - 1] : RANKS[RANKS.length - 1] + (lvl - RANKS.length) * LEGEND_STEP);
const lvlAt = (xp) => {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1]) i++;
  return i + 1 === RANKS.length ? RANKS.length + Math.floor((xp - RANKS[i]) / LEGEND_STEP) : i + 1;
};
/** Rang zu einem Punktestand: lvl ab 1, name = Index des Namens (0 … 8), extra = wievielte weitere Stufe dieses Namens (0 = die erste) */
export function rankAt(xp) {
  xp = Math.max(0, Math.floor(Number(xp) || 0));
  const lvl = lvlAt(xp), from = rankXp(lvl), to = rankXp(lvl + 1);
  let name = 0;
  while (name + 1 < RANK_NAMES.length && xp >= RANK_NAMES[name + 1]) name++;
  return { lvl, name, extra: lvl - lvlAt(RANK_NAMES[name]), from, to, frac: Math.min(1, (xp - from) / (to - from)) };
}

/** Ab welchem Rang eine Stufe, ein Modus oder ein Extra offen ist (aus PATH) */
export const UNLOCK_RANK = { leicht: 1, ...Object.fromEntries(PATH.map(([, what], k) => [what, k + 2]).filter(([what]) => what !== 'truhe')) };
const UNLOCK_LVLS = Object.values(UNLOCK_RANK);
/** Bringt dieser Rang eine Truhe? Jeder ab 2, der nichts freischaltet, auch die Ränge nach dem letzten in PATH. */
export const isChest = (lvl) => lvl >= 2 && !UNLOCK_LVLS.includes(lvl);
/** Wie viele Truhen bis zu diesem Rang zustehen */
const chestsUpTo = (lvl) => { let n = 0; for (let l = 2; l <= lvl; l++) if (isChest(l)) n++; return n; };

/**
 * Schmuckstücke zum Aussuchen, in der Reihenfolge der Sammlung. kind: sky = Himmel, land = Landschaft, gast = Gäste am
 * Himmel, pal = Farbwelt der Zonen, x = Kreuz-Zeichen, fx = Funken.
 * Sie kommen zufällig aus den Truhen der Ränge (Wunsch 26.12.2026), an keinen festen Rang gebunden.
 * gift: gibt es als Dankeschön sofort, wenn „Werbung entfernen“ gekauft ist (erspielen lässt es sich trotzdem).
 * Aussehen (Farben, Formen) steht in js/schmuck.js. Die ids stehen in Spielständen: nicht umbenennen.
 * Neues Schmuckstück: hier eintragen. Wer schon weiter ist, bekommt es mit den nächsten Rängen.
 */
const GIFT_ID = 'pal:regenbogen';
export const ITEMS = [
  'sky:tag', 'sky:nacht', 'sky:morgen', 'sky:abend',
  'land:schnee', 'land:kueste', 'land:wueste', 'land:herbst',
  'gast:ballons', 'gast:voegel', 'gast:drachen', 'gast:flocken',
  'pal:sorbet', 'pal:zuckerwatte', 'pal:lagune', 'pal:herbst', 'pal:regenbogen', 'pal:nordlicht', 'pal:retro',
  'x:leucht', 'x:wolke', 'x:feder', 'x:pfote', 'x:punkt',
  'fx:sterne', 'fx:herzen', 'fx:blueten',
].map((id) => ({ id, kind: id.split(':')[0], ...(id === GIFT_ID ? { gift: true } : {}) }));
export const KINDS = ['sky', 'land', 'gast', 'pal', 'x', 'fx'];
/** Was jeder von Anfang an hat: Himmel nach Tageszeit, grüne Hügel, keine Gäste, Bonbon-Farben, das schlichte Kreuz, die gewohnten Funken */
export const BASE = { sky: 'sky:auto', land: 'land:huegel', gast: 'gast:keine', pal: 'pal:bonbon', x: 'x:kreuz', fx: 'fx:funken' };
const itemOf = (id) => ITEMS.find((x) => x.id === id);
/** Das Dankeschön für „Werbung entfernen“ */
export const GIFT = GIFT_ID;

/** Was ein Rang bringt: [{ type: 'unlock', key }] oder [{ type: 'chest' }] */
export function rewards(lvl) {
  if (isChest(lvl)) return [{ type: 'chest' }];
  return Object.keys(UNLOCK_RANK).filter((k) => UNLOCK_RANK[k] === lvl && lvl > 1).map((key) => ({ type: 'unlock', key }));
}

/**
 * Spielstand des Flugbuchs, auch aus kaputten oder älteren Ständen immer vollständig:
 * got = bis zu diesem Rang sind die Belohnungen gezeigt · own = Schmuck, der dem Spieler gehört ·
 * use = was gerade angelegt ist, je Art · fresh = neu und noch nicht angesehen · news = „Neu“ am Rang auf dem Startbildschirm ·
 * gift = das Dankeschön für „Werbung entfernen“ ist schon überreicht ·
 * due = gezogen, wartet aber noch in der Truhe (gehört dem Spieler erst, wenn sie aufgeht) ·
 * at = aus der Truhe welches Rangs ein Schmuckstück kam (so viele Einträge wie gezogene Truhen)
 */
export function cleanRang(r) {
  const got = Number.isFinite(r?.got) ? Math.max(1, Math.floor(r.got)) : 1;
  const ids = (a) => [...new Set(Array.isArray(a) ? a.filter((id) => itemOf(id)) : [])];
  const use = {};
  for (const k of KINDS) use[k] = typeof r?.use?.[k] === 'string' && (r.use[k] === BASE[k] || itemOf(r.use[k])?.kind === k) ? r.use[k] : BASE[k];
  const own = ids(r?.own), due = ids(r?.due).filter((id) => !own.includes(id)), at = {};
  for (const id of [...own, ...due]) if (Number.isInteger(r?.at?.[id]) && r.at[id] >= 2) at[id] = r.at[id];
  return { got, own, use, fresh: ids(r?.fresh), news: !!r?.news, gift: !!r?.gift, due, at };
}

/** Gehört dem Spieler dieses Schmuckstück? noAds = „Werbung entfernen“ ist gekauft */
export function owns(R, id, noAds = false) {
  if (Object.values(BASE).includes(id)) return true;
  const x = itemOf(id);
  if (!x) return false;
  // Was noch in der Truhe wartet (due), gehört noch nicht: Nichts wird versteckt freigeschaltet (Wunsch 26.12.2026).
  return R.own.includes(id) || !!(x.gift && noAds);
}
/** Was gerade angelegt ist. Fällt auf das Gewohnte zurück, wenn es dem Spieler nicht (mehr) gehört, z. B. nach einer Erstattung. */
export const using = (R, kind, noAds = false) => (owns(R, R.use[kind], noAds) ? R.use[kind] : BASE[kind]);

/** Was noch in keiner Truhe war: weder im Besitz noch gezogen */
export const pool = (R, noAds = false) => ITEMS.filter((x) => !owns(R, x.id, noAds) && !R.due.includes(x.id));

/**
 * Ein Schmuckstück für die nächste Truhe ziehen (null, wenn es keins mehr gibt). Gewichteter Zufall, damit die Arten
 * halbwegs gleichmäßig kommen (Wunsch 26.12.2026): nie zweimal hintereinander dieselbe Art, solange eine andere etwas
 * hat, und eine Art, von der noch viel fehlt, kommt deutlich eher dran (Anteil des Fehlenden hoch 8). Innerhalb der Art
 * ist jedes Stück gleich wahrscheinlich. Durchgerechnet mit sechs Arten: Nach acht Truhen hat man in 92 % der Fälle
 * von jeder Art etwas, spätestens nach zehn.
 */
function pick(R, noAds, rnd) {
  const rest = pool(R, noAds);
  if (!rest.length) return null;
  const lastId = Object.keys(R.at).sort((a, b) => R.at[b] - R.at[a])[0], last = lastId && itemOf(lastId).kind;
  let kinds = KINDS.filter((k) => rest.some((x) => x.kind === k));
  if (kinds.length > 1) kinds = kinds.filter((k) => k !== last);
  const w = kinds.map((k) => (rest.filter((x) => x.kind === k).length / ITEMS.filter((x) => x.kind === k).length) ** 8);
  let r = rnd() * w.reduce((a, b) => a + b, 0), i = 0;
  while (i < w.length - 1 && r >= w[i]) r -= w[i++];
  const list = rest.filter((x) => x.kind === kinds[i]);
  return list[Math.min(list.length - 1, Math.floor(rnd() * list.length))];
}

/**
 * Truhen füllen, die bis zu diesem Rang zustehen und noch nicht gezogen sind: je Truhe ein Schmuckstück nach R.due.
 * → die gezogenen [{ type: 'item', id, lvl }]. Zieht auch nach, wenn ein Spielstand weniger hat, als ihm zusteht
 * (älterer Stand, oder es gibt seit einem Update neue Schmuckstücke).
 */
export function fill(R, lvl, { noAds = false, rnd = Math.random } = {}) {
  const items = [], used = Object.values(R.at);
  for (let l = 2, owed = chestsUpTo(lvl) - used.length; l <= lvl && owed > 0; l++) {
    if (!isChest(l) || used.includes(l)) continue;
    const x = pick(R, noAds, rnd);
    if (!x) break;
    R.due.push(x.id); R.at[x.id] = l; owed--;
    items.push({ type: 'item', id: x.id, lvl: l });
  }
  return items;
}

/**
 * Belohnungen aller Ränge, die mit diesem Punktestand neu erreicht sind.
 * → { from, to, fixed (Freischaltungen), items (Schmuckstücke aus den Truhen) } oder null.
 * Freischaltungen gelten sofort. Schmuckstücke legt grant nur in die Truhe (R.due); dem Spieler gehören sie erst,
 * wenn openChest sie herausholt.
 */
export function grant(R, points, opts = {}) {
  const lvl = rankAt(points).lvl;
  if (lvl <= R.got) return null;
  const from = R.got, fixed = [];
  for (let l = from + 1; l <= lvl; l++) for (const w of rewards(l)) if (w.type === 'unlock') fixed.push({ ...w, lvl: l });
  R.got = lvl;
  const items = fill(R, lvl, opts);
  if (fixed.length) R.news = true;
  return { from, to: lvl, fixed, items };
}

/** Die Truhe geht auf: Alles, was wartet, gehört jetzt dem Spieler. → [{ type: 'item', id }], leer, wenn nichts wartet */
export function openChest(R) {
  const list = R.due.map((id) => ({ type: 'item', id }));
  for (const w of list) {
    if (!R.own.includes(w.id)) R.own.push(w.id);
    if (!R.fresh.includes(w.id)) R.fresh.push(w.id);
  }
  if (list.length) R.news = true;
  R.due = [];
  return list;
}

/**
 * „Werbung entfernen“ gehört dem Spieler: das Dankeschön einmal überreichen.
 * → das Schmuckstück, wenn es dadurch neu ist, sonst null (schon überreicht oder längst aus einer Truhe)
 */
export function thank(R) {
  if (R.gift) return null;
  R.gift = true;
  if (owns(R, GIFT)) return null;
  // Lag es gerade in der Truhe, kommt es jetzt als Dankeschön; die Truhe wird beim nächsten fill neu gefüllt
  if (R.due.includes(GIFT)) { R.due = R.due.filter((id) => id !== GIFT); delete R.at[GIFT]; }
  if (!R.fresh.includes(GIFT)) R.fresh.push(GIFT);
  R.news = true;
  return { type: 'item', id: GIFT };
}
