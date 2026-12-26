// Die Crew: Tierpiloten, die nach und nach dazukommen und dann auf jedem Brett mitfliegen.
// Wer dabei ist, folgt nur aus der Zahl der Landungen (gelöste Rätsel): nichts verfällt, keine Serie, kein Datum, kein Zufall.
// Reine Daten und Rechnung ohne Oberfläche, damit tests/einstieg.test.mjs sie prüfen kann.

/** at: ab dieser Landung dabei. color: Funken beim Landen. Namen haben sie keine (Tobias, 26.12.2026), id ist nur der Dateiname. */
export const PILOTS = [
  { id: 'mochi', at: 1, color: '#2ec4b6' },
  { id: 'pip', at: 2, color: '#8fd8ff' },
  { id: 'fenn', at: 4, color: '#5dbb4b' },
  { id: 'kiko', at: 7, color: '#ff5a4e' },
  { id: 'bruno', at: 11, color: '#ffc531' },
  { id: 'dotti', at: 16, color: '#3b6cf6' },
  { id: 'koa', at: 22, color: '#7ccba2' },
  { id: 'olli', at: 30, color: '#25b5d8' },
  { id: 'suki', at: 40, color: '#ff8a73' },
];
/** Der Mensch: von Anfang an in der Crew und wie jedes Tier abwählbar (crew.off) */
export const HUMAN = { id: 'human', src: 'assets/glider-1.webp' };
export const pilotSrc = (p) => p.src || `assets/crew/${p.id}.webp`;

/** Spielstand der Crew, auch aus kaputten oder älteren Ständen immer vollständig */
export function cleanCrew(c) {
  const ids = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []);
  return { seen: ids(c?.seen), off: ids(c?.off) };
}
export const joined = (landings) => PILOTS.filter((p) => landings >= p.at);
/** Der nächste Pilot und wie viele Landungen noch fehlen, null = alle da */
export function nextPilot(landings) {
  const p = PILOTS.find((x) => landings < x.at);
  return p ? { pilot: p, left: p.at - landings, from: PILOTS[PILOTS.indexOf(p) - 1]?.at || 0 } : null;
}
/** Wer genau mit dieser Landung dazugekommen ist */
export const joinedNow = (landings) => PILOTS.find((p) => p.at === landings) || null;

/**
 * Wer auf einem Brett mit n Zonen fliegt: Tiere der Crew (gemischt nach seed, also je Rätsel fest) und die sechs
 * bunten Schirme mit Menschen. Ist der Mensch dabei, hat er genau einen festen Platz; macht er
 * Pause, fliegen nur Tiere. Reichen die Tiere nicht für alle Zonen, füllen die bunten Schirme immer auf.
 * guests gehen bei den Tieren vor (frisch dazugekommen).
 * → Liste mit n Einträgen: { pilot } oder { base: 0 … 5 }
 */
export function lineup(n, { crew, landings, seed = 0, guests = [], rng }) {
  const pool = joined(landings).filter((p) => !crew.off.includes(p.id));
  const first = guests.filter((p, i) => guests.indexOf(p) === i);
  const rest = mix(pool.filter((p) => !first.includes(p)), rng(seed));
  const animals = [...first, ...rest].slice(0, n - (crew.off.includes(HUMAN.id) ? 0 : 1));
  const team = animals.map((pilot) => ({ pilot }));
  for (let k = 0; team.length < n; k++) team.push({ base: k % 6 });
  return mix(team, rng(seed + 1));
}
function mix(a, rnd) {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
