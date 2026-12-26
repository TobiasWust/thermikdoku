// Punkte, Pilotenränge und was ein Aufstieg bringt: das Flugbuch (Dezember 2026).
// Die Ränge öffnen wie bisher Stufen, Modi und Extras. Dazu bringt jeder Rang bis 13 etwas zum Aussuchen:
// einen Himmel, eine Farbwelt für die Zonen oder andere Funken, und alle paar Ränge ein neues Abzeichen.
// Alles ist nur Aussehen und alles lässt sich erspielen. Es gibt keinen Kauf dafür, kein Datum, keine Serie, nichts verfällt.
// Einzige Kleinigkeit: Wer „Werbung entfernen“ gekauft hat, bekommt die Farbwelt Regenbogen sofort statt erst mit Rang 9.
// Reine Daten und Rechnung ohne Oberfläche, damit tests/rang.test.mjs sie prüfen kann.

/** Punktgrenzen der benannten Ränge (Rang 1 … 9); die Namen stehen in i18n/*.json als rank.0 … rank.8 */
export const RANKS = [0, 250, 700, 1500, 3000, 5500, 9000, 14000, 21000];
/** Danach alle 9000 Punkte ein weiterer Legenden-Rang */
export const LEGEND_STEP = 9000;

/** Rang zu einem Punktestand: lvl ab 1, name = Index des Namens (0 … 8), extra = wievielter Legenden-Rang darüber */
export function rankAt(xp) {
  xp = Math.max(0, Math.floor(Number(xp) || 0));
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1]) i++;
  let from = RANKS[i], to = RANKS[i + 1], lvl = i + 1, extra = 0;
  if (to == null) {
    extra = Math.floor((xp - from) / LEGEND_STEP);
    from += extra * LEGEND_STEP; to = from + LEGEND_STEP; lvl += extra;
  }
  return { lvl, name: i, extra, from, to, frac: Math.min(1, (xp - from) / (to - from)) };
}
/** Ab wie vielen Punkten ein Rang erreicht ist */
export const rankXp = (lvl) => (lvl <= RANKS.length ? RANKS[Math.max(1, lvl) - 1] : RANKS[RANKS.length - 1] + (lvl - RANKS.length) * LEGEND_STEP);

/** Ab welchem Rang eine Stufe, ein Modus oder ein Extra offen ist */
export const UNLOCK_RANK = {
  leicht: 1, mittel: 2, schwer: 3, experte: 4,
  ohnetipps: 5, zeitflug: 5, wolkenflug: 6, expedition: 7, gegenwind: 8,
};

/** Abzeichen: Farbe der Rangnummer, das höchste erreichte gilt */
export const BADGES = [{ id: 'bronze', lvl: 5 }, { id: 'silber', lvl: 7 }, { id: 'gold', lvl: 9 }, { id: 'regenbogen', lvl: 13 }];
export const badgeAt = (lvl) => BADGES.filter((b) => lvl >= b.lvl).pop()?.id || null;

/**
 * Schmuckstücke zum Aussuchen. kind: sky = Himmel, pal = Farbwelt der Zonen, fx = Funken. at = Rang, der es bringt.
 * gift: gibt es als Dankeschön sofort, wenn „Werbung entfernen“ gekauft ist (erspielen lässt es sich trotzdem).
 * Aussehen (Farben, Formen) steht in js/schmuck.js. Die ids stehen in Spielständen: nicht umbenennen.
 */
export const ITEMS = [
  { id: 'sky:tag', kind: 'sky', at: 2 },
  { id: 'pal:sorbet', kind: 'pal', at: 2 },
  { id: 'sky:nacht', kind: 'sky', at: 3 },
  { id: 'fx:sterne', kind: 'fx', at: 3 },
  { id: 'pal:zuckerwatte', kind: 'pal', at: 4 },
  { id: 'fx:herzen', kind: 'fx', at: 5 },
  { id: 'pal:lagune', kind: 'pal', at: 6 },
  { id: 'sky:morgen', kind: 'sky', at: 7 },
  { id: 'pal:herbst', kind: 'pal', at: 8 },
  { id: 'pal:regenbogen', kind: 'pal', at: 9, gift: true },
  { id: 'sky:abend', kind: 'sky', at: 10 },
  { id: 'pal:nordlicht', kind: 'pal', at: 11 },
  { id: 'fx:blueten', kind: 'fx', at: 12 },
  { id: 'pal:retro', kind: 'pal', at: 13 },
];
export const KINDS = ['sky', 'pal', 'fx'];
/** Was jeder von Anfang an hat: Himmel nach Tageszeit, Bonbon-Farben, die gewohnten Funken */
export const BASE = { sky: 'sky:auto', pal: 'pal:bonbon', fx: 'fx:funken' };
const itemOf = (id) => ITEMS.find((x) => x.id === id);
/** Das Dankeschön für „Werbung entfernen“ */
export const GIFT = ITEMS.find((x) => x.gift).id;
/** Der letzte Rang, der noch etwas bringt */
export const LAST_REWARD = Math.max(...ITEMS.map((x) => x.at), ...BADGES.map((b) => b.lvl), ...Object.values(UNLOCK_RANK));

/** Was ein Rang bringt: [{ type: 'unlock', key } | { type: 'badge', id } | { type: 'item', id }] */
export function rewards(lvl) {
  const out = Object.keys(UNLOCK_RANK).filter((k) => UNLOCK_RANK[k] === lvl && lvl > 1).map((key) => ({ type: 'unlock', key }));
  for (const b of BADGES) if (b.lvl === lvl) out.push({ type: 'badge', id: b.id });
  for (const x of ITEMS) if (x.at === lvl) out.push({ type: 'item', id: x.id });
  return out;
}

/**
 * Spielstand des Flugbuchs, auch aus kaputten oder älteren Ständen immer vollständig:
 * got = bis zu diesem Rang sind die Belohnungen gezeigt · own = Schmuck, der unabhängig vom Rang gehört (von früher) ·
 * use = was gerade angelegt ist, je Art · fresh = neu und noch nicht angesehen · news = „Neu“ am Rang auf dem Startbildschirm ·
 * gift = das Dankeschön für „Werbung entfernen“ ist schon überreicht
 */
export function cleanRang(r) {
  const got = Number.isFinite(r?.got) ? Math.max(1, Math.floor(r.got)) : 1;
  const ids = (a) => [...new Set(Array.isArray(a) ? a.filter((id) => itemOf(id)) : [])];
  const use = {};
  for (const k of KINDS) use[k] = typeof r?.use?.[k] === 'string' && (r.use[k] === BASE[k] || itemOf(r.use[k])?.kind === k) ? r.use[k] : BASE[k];
  return { got, own: ids(r?.own), use, fresh: ids(r?.fresh), news: !!r?.news, gift: !!r?.gift };
}

/** Gehört dem Spieler dieses Schmuckstück? lvl = sein Rang, noAds = „Werbung entfernen“ ist gekauft */
export function owns(R, id, lvl, noAds = false) {
  if (Object.values(BASE).includes(id)) return true;
  const x = itemOf(id);
  if (!x) return false;
  // own: Wer „Immer Tag“ schon vor dem Flugbuch eingestellt hatte, behält es
  return lvl >= x.at || R.own.includes(id) || !!(x.gift && noAds);
}
/** Was gerade angelegt ist. Fällt auf das Gewohnte zurück, wenn es dem Spieler nicht (mehr) gehört, z. B. nach einer Erstattung. */
export const using = (R, kind, lvl, noAds = false) => (owns(R, R.use[kind], lvl, noAds) ? R.use[kind] : BASE[kind]);

/**
 * Belohnungen aller Ränge, die mit diesem Punktestand neu erreicht sind.
 * → { from, to, fixed (Freischaltungen und Abzeichen), items (Schmuckstücke, kommen aus der Truhe) } oder null.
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
  for (const w of items) if (!R.fresh.includes(w.id)) R.fresh.push(w.id);
  if (fixed.length || items.length) R.news = true;
  return { from, to: lvl, fixed, items };
}

/**
 * „Werbung entfernen“ gehört dem Spieler: das Dankeschön einmal überreichen.
 * → das Schmuckstück, wenn es dadurch neu ist, sonst null (schon überreicht oder längst erspielt)
 */
export function thank(R, lvl) {
  if (R.gift) return null;
  R.gift = true;
  if (owns(R, GIFT, lvl)) return null;
  if (!R.fresh.includes(GIFT)) R.fresh.push(GIFT);
  R.news = true;
  return { type: 'item', id: GIFT, lvl };
}
