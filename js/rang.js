// Punkte, Pilotenränge und was ein Aufstieg bringt: das Flugbuch (Dezember 2026).
// Jeder Rang ab 2 bringt genau eine Sache (Wunsch 26.12.2026): entweder eine Stufe, einen Modus oder ein Extra,
// oder etwas zum Aussuchen: einen Himmel, eine Farbwelt für die Zonen oder andere Funken.
// Schmuck ist nur Aussehen und alles lässt sich erspielen. Es gibt keinen Kauf dafür, kein Datum, keine Serie, nichts verfällt.
// Einzige Kleinigkeit: Wer „Werbung entfernen“ gekauft hat, bekommt die Farbwelt Regenbogen sofort statt erst mit ihrem Rang.
// Reine Daten und Rechnung ohne Oberfläche, damit tests/rang.test.mjs sie prüfen kann.

/**
 * Ab wie vielen Punkten welcher Rangname gilt; die Namen stehen in i18n/*.json als rank.0 … rank.8.
 * Das sind die Ränge von früher. Seit es mehr Ränge gibt, hat ein Name mehrere Stufen (Hüpfer, Hüpfer II, …).
 */
export const RANK_NAMES = [0, 250, 700, 1500, 3000, 5500, 9000, 14000, 21000];
/**
 * Der Weg: [Punkte, was der Rang bringt], Rang 2 zuerst. Ein Wort ist eine Freischaltung (Stufe, Modus, Extra),
 * 'art:name' ein Schmuckstück. Freischaltungen liegen bei denselben Punkten wie früher oder darunter, nie später:
 * Wer etwas offen hatte, behält es (Test). Schmuck liegt dazwischen, damit es öfter einen Aufstieg gibt.
 */
export const PATH = [
  [120, 'pal:sorbet'], [250, 'mittel'], [450, 'sky:tag'], [700, 'schwer'], [1050, 'fx:sterne'], [1500, 'experte'],
  [2000, 'sky:nacht'], [2500, 'ohnetipps'], [3000, 'zeitflug'], [3700, 'pal:zuckerwatte'], [4500, 'fx:herzen'],
  [5500, 'wolkenflug'], [7000, 'pal:lagune'], [9000, 'expedition'], [11500, 'sky:morgen'], [14000, 'gegenwind'],
  [17500, 'pal:herbst'], [21000, 'pal:regenbogen'], [26000, 'sky:abend'], [32000, 'pal:nordlicht'],
  [39000, 'fx:blueten'], [47000, 'pal:retro'],
];
/** Punktgrenzen der Ränge 1 … 23 */
export const RANKS = [0, ...PATH.map((p) => p[0])];
/** Danach alle 9000 Punkte ein weiterer Rang (bringt nichts mehr, zählt aber weiter) */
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
export const UNLOCK_RANK = { leicht: 1, ...Object.fromEntries(PATH.map(([, what], k) => [what, k + 2]).filter(([what]) => !what.includes(':'))) };

/**
 * Schmuckstücke zum Aussuchen (aus PATH). kind: sky = Himmel, pal = Farbwelt der Zonen, fx = Funken. at = Rang, der es bringt.
 * gift: gibt es als Dankeschön sofort, wenn „Werbung entfernen“ gekauft ist (erspielen lässt es sich trotzdem).
 * Aussehen (Farben, Formen) steht in js/schmuck.js. Die ids stehen in Spielständen: nicht umbenennen.
 */
const GIFT_ID = 'pal:regenbogen';
export const ITEMS = PATH.map(([, id], k) => ({ id, kind: id.split(':')[0], at: k + 2, ...(id === GIFT_ID ? { gift: true } : {}) })).filter((x) => x.id.includes(':'));
export const KINDS = ['sky', 'pal', 'fx'];
/** Was jeder von Anfang an hat: Himmel nach Tageszeit, Bonbon-Farben, die gewohnten Funken */
export const BASE = { sky: 'sky:auto', pal: 'pal:bonbon', fx: 'fx:funken' };
const itemOf = (id) => ITEMS.find((x) => x.id === id);
/** Das Dankeschön für „Werbung entfernen“ */
export const GIFT = ITEMS.find((x) => x.gift).id;
/** Der letzte Rang, der noch etwas bringt */
export const LAST_REWARD = Math.max(...ITEMS.map((x) => x.at), ...Object.values(UNLOCK_RANK));

/** Was ein Rang bringt: [{ type: 'unlock', key } | { type: 'item', id }] */
export function rewards(lvl) {
  const out = Object.keys(UNLOCK_RANK).filter((k) => UNLOCK_RANK[k] === lvl && lvl > 1).map((key) => ({ type: 'unlock', key }));
  for (const x of ITEMS) if (x.at === lvl) out.push({ type: 'item', id: x.id });
  return out;
}

/**
 * Spielstand des Flugbuchs, auch aus kaputten oder älteren Ständen immer vollständig:
 * got = bis zu diesem Rang sind die Belohnungen gezeigt · own = Schmuck, der unabhängig vom Rang gehört (von früher) ·
 * use = was gerade angelegt ist, je Art · fresh = neu und noch nicht angesehen · news = „Neu“ am Rang auf dem Startbildschirm ·
 * gift = das Dankeschön für „Werbung entfernen“ ist schon überreicht ·
 * due = erspielt, wartet aber noch in der Truhe (gehört dem Spieler erst, wenn sie aufgeht)
 */
export function cleanRang(r) {
  const got = Number.isFinite(r?.got) ? Math.max(1, Math.floor(r.got)) : 1;
  const ids = (a) => [...new Set(Array.isArray(a) ? a.filter((id) => itemOf(id)) : [])];
  const use = {};
  for (const k of KINDS) use[k] = typeof r?.use?.[k] === 'string' && (r.use[k] === BASE[k] || itemOf(r.use[k])?.kind === k) ? r.use[k] : BASE[k];
  return { got, own: ids(r?.own), use, fresh: ids(r?.fresh), news: !!r?.news, gift: !!r?.gift, due: ids(r?.due) };
}

/** Gehört dem Spieler dieses Schmuckstück? lvl = sein Rang, noAds = „Werbung entfernen“ ist gekauft */
export function owns(R, id, lvl, noAds = false) {
  if (Object.values(BASE).includes(id)) return true;
  const x = itemOf(id);
  if (!x) return false;
  // own: Wer „Immer Tag“ schon vor dem Flugbuch eingestellt hatte, behält es
  // due: Der Rang ist erreicht, die Truhe aber noch zu. Nichts wird versteckt freigeschaltet (Wunsch 26.12.2026).
  return (lvl >= x.at && !R.due.includes(id)) || R.own.includes(id) || !!(x.gift && noAds);
}
/** Was gerade angelegt ist. Fällt auf das Gewohnte zurück, wenn es dem Spieler nicht (mehr) gehört, z. B. nach einer Erstattung. */
export const using = (R, kind, lvl, noAds = false) => (owns(R, R.use[kind], lvl, noAds) ? R.use[kind] : BASE[kind]);

/**
 * Belohnungen aller Ränge, die mit diesem Punktestand neu erreicht sind.
 * → { from, to, fixed (Freischaltungen), items (Schmuckstücke) } oder null.
 * Freischaltungen gelten sofort. Schmuckstücke legt grant nur in die Truhe (R.due); dem Spieler gehören sie erst,
 * wenn openChest sie herausholt. So kann die Truhe warten, wenn im selben Flug schon ein Tier aus der Truhe kam.
 * Was schon vorher gehörte (Dankeschön, alte Einstellung), steht nicht noch einmal in items.
 */
export function grant(R, points, { noAds = false } = {}) {
  const lvl = rankAt(points).lvl;
  if (lvl <= R.got) return null;
  const from = R.got, fixed = [], items = [];
  for (let l = from + 1; l <= lvl; l++) {
    for (const w of rewards(l)) {
      if (w.type !== 'item') fixed.push({ ...w, lvl: l });
      else if (!owns(R, w.id, from, noAds)) items.push({ ...w, lvl: l });
    }
  }
  R.got = lvl;
  for (const w of items) if (!R.due.includes(w.id)) R.due.push(w.id);
  if (fixed.length) R.news = true;
  return { from, to: lvl, fixed, items };
}

/** Die Truhe geht auf: Alles, was wartet, gehört jetzt dem Spieler. → [{ type: 'item', id }], leer, wenn nichts wartet */
export function openChest(R) {
  const list = R.due.map((id) => ({ type: 'item', id }));
  for (const w of list) if (!R.fresh.includes(w.id)) R.fresh.push(w.id);
  if (list.length) R.news = true;
  R.due = [];
  return list;
}

/**
 * „Werbung entfernen“ gehört dem Spieler: das Dankeschön einmal überreichen.
 * → das Schmuckstück, wenn es dadurch neu ist, sonst null (schon überreicht oder längst erspielt)
 */
export function thank(R, lvl) {
  if (R.gift) return null;
  R.gift = true;
  if (owns(R, GIFT, lvl)) return null;
  R.due = R.due.filter((id) => id !== GIFT); // lag es gerade in der Truhe, kommt es jetzt als Dankeschön
  if (!R.fresh.includes(GIFT)) R.fresh.push(GIFT);
  R.news = true;
  return { type: 'item', id: GIFT, lvl };
}
