// Die Crew: Tierpiloten, die nach und nach dazukommen und dann auf jedem Brett mitfliegen.
// WANN einer kommt, folgt nur aus der Zahl der Landungen (gelöste Rätsel): nichts verfällt, keine Serie, kein Datum.
// WELCHER kommt, ist Zufall (Paket am Schirm, showParty in game.js). Wer da ist, steht in crew.order und bleibt.
// Reine Daten und Rechnung ohne Oberfläche, damit tests/einstieg.test.mjs sie prüfen kann.

/** color: Strahlen und Funken. Namen haben sie keine (Tobias, 26.12.2026), id ist nur der Dateiname. */
export const PILOTS = [
  { id: 'mochi', color: '#2ec4b6' },
  { id: 'pip', color: '#8fd8ff' },
  { id: 'fenn', color: '#5dbb4b' },
  { id: 'kiko', color: '#ff5a4e' },
  { id: 'bruno', color: '#ffc531' },
  { id: 'dotti', color: '#3b6cf6' },
  { id: 'koa', color: '#7ccba2' },
  { id: 'olli', color: '#25b5d8' },
  { id: 'suki', color: '#ff8a73' },
];
/** Bei dieser Landung kommt der 1., 2., 3. … Pilot */
export const JOIN_AT = [1, 4, 9, 16, 25, 36, 49, 64, 80];
/** Der Mensch ist von Anfang an dabei und hat auf jedem Brett genau einen festen Platz */
export const HUMAN = { id: 'human', src: 'assets/glider-1.webp' };
export const pilotSrc = (p) => p.src || `assets/crew/${p.id}.webp`;
const byId = (id) => PILOTS.find((p) => p.id === id);

/**
 * Spielstand der Crew, auch aus kaputten oder älteren Ständen immer vollständig: { seen, order }.
 * Ältere Stände kennen order noch nicht: Wer schon zu sehen war, bleibt. Wem nach Landungen mehr zustehen, der bekommt sie
 * gleich, bis auf einen: Der kommt mit der nächsten Landung im Paket, damit auch alte Hasen die Party sehen.
 */
export function cleanCrew(c, landings = 0, rnd = Math.random) {
  const ids = (a) => [...new Set(Array.isArray(a) ? a.filter(byId) : [])];
  const crew = { seen: ids(c?.seen), order: ids(Array.isArray(c?.order) ? c.order : c?.seen) };
  if (!Array.isArray(c?.order)) while (crew.order.length < due(landings) - 1) crew.order.push(pick(crew, rnd).id);
  return crew;
}
const due = (landings) => JOIN_AT.filter((at) => landings >= at).length;
const waiting = (crew) => PILOTS.filter((p) => !crew.order.includes(p.id));
const pick = (crew, rnd) => { const w = waiting(crew); return w[Math.floor(rnd() * w.length)]; };

export const joined = (crew) => crew.order.map(byId);
/** Nach einer Landung: Kommt jemand dazu? Trägt ihn ein und gibt ihn zurück, sonst null */
export function draw(crew, landings, rnd = Math.random) {
  if (crew.order.length >= due(landings)) return null;
  const p = pick(crew, rnd);
  crew.order.push(p.id);
  return p;
}
/** Wie viele Landungen fehlen bis zum nächsten Piloten (left) und wie weit ist der Weg schon (done 0 … 1), null = alle da */
export function nextPilot(crew, landings) {
  const k = crew.order.length;
  if (k >= PILOTS.length) return null;
  const at = JOIN_AT[k], from = JOIN_AT[k - 1] || 0;
  return { left: Math.max(1, at - landings), done: Math.min(1, Math.max(0, (landings - from) / (at - from))) };
}

/**
 * Wer auf einem Brett mit n Zonen fliegt: der Mensch auf genau einem Platz, sonst Tiere der Crew (gemischt nach seed,
 * also je Rätsel fest). Reichen die Tiere nicht, füllen die sechs bunten Schirme auf.
 * guests gehen bei den Tieren vor (frisch dazugekommen).
 * → Liste mit n Einträgen: { pilot } oder { base: 0 … 5 }
 */
export function lineup(n, { crew, seed = 0, guests = [], rng }) {
  const first = guests.filter((p, i) => guests.indexOf(p) === i);
  const rest = mix(joined(crew).filter((p) => !first.includes(p)), rng(seed));
  const team = [...first, ...rest].slice(0, n - 1).map((pilot) => ({ pilot }));
  for (let k = 0; team.length < n; k++) team.push({ base: k % 6 });
  return mix(team, rng(seed + 1));
}
function mix(a, rnd) {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
