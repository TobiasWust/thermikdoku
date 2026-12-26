// Verschickte Rätsel: Was steht im Link, und was kommt beim Freund an? Reine Regeln ohne Oberfläche (tests/teilen.test.mjs).
//
// Das ganze Rätsel steckt im Link selbst: Größe und Zonengrenzen als Zahl. Kein Server schlägt etwas nach, der Rätselgenerator
// darf sich ändern, und vom Spieler steht nichts darin (kein Name, kein Spielstand, keine Zeit).
//   https://littlelift.games/go/thermikdoku?src=friend&m=referral&c=p_<code>   Kurzlink: Android mit App → App, sonst Google Play; iPhone → App Store
//   dev.wust.thermikdoku://p/<code>                                           App, wenn sie da ist (Werft-Build mit WerftShare)
//   …&referrer=utm_source=friend&utm_campaign=p_<code>                        frische Installation aus Google Play
//   https://thermikdoku.de/?raetsel=<code>                                    nur zum Testen, kein Link führt dorthin
import { solve, gradePuzzle } from './puzzle.js';

export const STORE = 'https://littlelift.games/go/thermikdoku?src=friend&m=referral';
const MIN = 5, MAX = 12;
const digits = (n) => Math.ceil(2 * n * (n - 1) / Math.log2(36));
// Alle inneren Kanten in fester Reihenfolge: rechts, dann unten
function* edges(n) { for (let i = 0; i < n * n; i++) { if (i % n < n - 1) yield [i, i + 1]; if (i + n < n * n) yield [i, i + n]; } }

/** Rätsel → kurzer Code aus a–z und 0–9 (5×5: 9 Zeichen, 8×8: 23, 12×12: 53; Kampagnen dürfen höchstens 60 haben) */
export function encode({ n, regions }) {
  let v = 0n;
  for (const [a, b] of edges(n)) v = v * 2n + (regions[a] === regions[b] ? 0n : 1n);
  return n.toString(36) + v.toString(36).padStart(digits(n), '0');
}

const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 1; };
/** Code → vollständiges Rätsel oder null. Nimmt nur, was genau eine Lösung hat und ohne Raten geht */
export function decode(text) {
  const code = String(text || '').toLowerCase();
  if (!/^[5-9a-c][0-9a-z]+$/.test(code)) return null;
  const n = parseInt(code[0], 36);
  if (n < MIN || n > MAX || code.length !== 1 + digits(n)) return null;
  let v = 0n;
  for (const c of code.slice(1)) v = v * 36n + BigInt(parseInt(c, 36));
  const list = [...edges(n)];
  if (v >> BigInt(list.length)) return null;
  const up = Array.from({ length: n * n }, (_, i) => i), root = (i) => { while (up[i] !== i) i = up[i]; return i; };
  const wall = list.map((_, k) => (v >> BigInt(list.length - 1 - k)) & 1n);
  list.forEach(([a, b], k) => { if (!wall[k]) up[root(b)] = root(a); });
  const ids = new Map(), regions = up.map((_, i) => { const r = root(i); if (!ids.has(r)) ids.set(r, ids.size); return ids.get(r); });
  if (ids.size !== n || list.some(([a, b], k) => !!wall[k] !== (regions[a] !== regions[b]))) return null;
  const s = solve(regions, n, 2);
  if (s.length !== 1) return null;
  const grade = gradePuzzle(n, regions);
  if (!grade.ok) return null;
  return { n, regions, solution: Array.from(s[0]), colorSeed: hash(code), difficulty: diffFor(n, grade), grade };
}
const diffFor = (n, g) => (n === 5 || (n === 6 && g.maxTech <= 2) ? 'leicht' : n <= 7 || (n >= 9 && n <= 10 && g.maxTech <= 2) ? 'mittel' : n === 8 ? 'schwer' : n <= 10 ? 'experte' : 'expedition');

export const linkFor = (p) => `${STORE}&c=p_${encode(p)}`;

/** Welches Rätsel kommt da? Aus App-Link, Herkunft der Installation oder (Test) Adresse des Browserspiels */
export function arrivalFrom({ search = '', link = '', referrer = '' } = {}) {
  const web = new URLSearchParams(search).get('raetsel');
  if (web) return decode(web);
  const app = /^[a-z][\w.+-]*:\/\/p\/(\w{1,60})\/?$/i.exec(link || '');
  if (app) return decode(app[1]);
  const q = new URLSearchParams(referrer || ''), camp = q.get('utm_source') === 'friend' && /^p_(\w{1,58})$/.exec(q.get('utm_campaign') || '');
  return camp ? decode(camp[1]) : null;
}

/** In der Android-App bringt erst der Werft-Build mit WerftShare das Teilen-Menü mit; ohne wäre der Knopf eine Sackgasse */
export const shareReady = () => !window.Werft?.app || (typeof navigator.share === 'function' && typeof navigator.canShare === 'function');
