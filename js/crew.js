// Die Crew: Tierpiloten, die nach und nach dazukommen und dann auf jedem Brett mitfliegen.
// Wer dabei ist, folgt nur aus der Zahl der Landungen (gelöste Rätsel): nichts verfällt, keine Serie, kein Datum, kein Zufall.
// Reine Daten und Rechnung ohne Oberfläche, damit tests/einstieg.test.mjs sie prüfen kann.

/** at: ab dieser Landung dabei. color: Funken beim Landen. Namen bleiben in allen Sprachen gleich. */
export const PILOTS = [
  { id: 'mochi', name: 'Mochi', at: 1, color: '#2ec4b6' },
  { id: 'pip', name: 'Pip', at: 2, color: '#8fd8ff' },
  { id: 'fenn', name: 'Fenn', at: 4, color: '#5dbb4b' },
  { id: 'kiko', name: 'Kiko', at: 7, color: '#ff5a4e' },
  { id: 'bruno', name: 'Bruno', at: 11, color: '#ffc531' },
  { id: 'dotti', name: 'Dotti', at: 16, color: '#3b6cf6' },
  { id: 'koa', name: 'Koa', at: 22, color: '#7ccba2' },
  { id: 'olli', name: 'Olli', at: 30, color: '#25b5d8' },
  { id: 'suki', name: 'Suki', at: 40, color: '#ff8a73' },
];
/** Nachtflieger: das Paket zum Kaufen (js/shop.js). Die freie Crew wird dadurch nicht kleiner oder langsamer. */
export const NIGHT = [
  { id: 'nox', name: 'Nox', color: '#ffd45c' },
  { id: 'vesper', name: 'Vesper', color: '#ff5fa2' },
  { id: 'rico', name: 'Rico', color: '#ff9a2e' },
  { id: 'pino', name: 'Pino', color: '#fff0a8' },
  { id: 'lumi', name: 'Lumi', color: '#ffe45a' },
  { id: 'bao', name: 'Bao', color: '#1c7d8f' },
];
export const pilotSrc = (p) => `assets/crew/${p.id}.webp`;

/** Spielstand der Crew, auch aus kaputten oder älteren Ständen immer vollständig */
export function cleanCrew(c) {
  const ids = (a) => (Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []);
  return { seen: ids(c?.seen), off: ids(c?.off), night: !!c?.night, tried: !!c?.tried };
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
 * Wer auf einem Brett mit n Zonen fliegt: erst Tiere der Crew (gemischt nach seed, also je Rätsel fest), dann die sechs
 * bunten Schirme. guests fliegen auf jeden Fall mit (frisch dazugekommen, Probeflug).
 * → Liste mit n Einträgen: { pilot } oder { base: 0 … 5 }
 */
export function lineup(n, { crew, landings, seed = 0, guests = [], rng }) {
  const pool = [...joined(landings), ...(crew.night ? NIGHT : [])].filter((p) => !crew.off.includes(p.id));
  const first = guests.filter((p, i) => guests.indexOf(p) === i).slice(0, n);
  const rest = mix(pool.filter((p) => !first.includes(p)), rng(seed));
  const animals = [...first, ...rest].slice(0, n);
  const team = animals.map((pilot) => ({ pilot }));
  for (let k = 0; team.length < n; k++) team.push({ base: k % 6 });
  return mix(team, rng(seed + 1));
}
function mix(a, rnd) {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
