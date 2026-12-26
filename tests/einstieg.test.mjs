// Erster Flug, sanfter Start, Crew und alte Spielstände. Aufruf: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TUTORIAL_PUZZLE as P, INTRO_STEPS, OWN_CROSSES, isIntro, isSolution, introStep, introMove, openCrosses } from '../js/tutorial.js';
import { gradePuzzle, generateFirstFlight, mulberry32 } from '../js/puzzle.js';
import { PILOTS, pilotSrc, cleanCrew, joined, nextPilot, draw, lineup, JOIN_AT } from '../js/crew.js';

const root = new URL('../', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, root), 'utf8');
const N = P.n, FIELDS = [...Array(N * N).keys()];
const solved = (c) => c.filter((v) => v === 2).length === N && FIELDS.every((i) => c[i] !== 2 || isSolution(i));

// Eigener, vom Spiel unabhängiger Löser: zählt alle Lösungen durch Ausprobieren
function solutions(n, regions) {
  const out = [];
  (function row(r, cols) {
    if (r === n) { out.push(cols); return; }
    for (let c = 0; c < n; c++) {
      if (cols.includes(c) || (r && Math.abs(cols[r - 1] - c) <= 1)) continue;
      if (cols.some((cc, rr) => regions[rr * n + cc] === regions[r * n + c])) continue;
      row(r + 1, [...cols, c]);
    }
  })(0, []);
  return out;
}

test('4×4: genau eine Lösung, ohne Raten lösbar', () => {
  assert.deepEqual(solutions(N, P.regions), [P.solution]);
  const g = gradePuzzle(N, P.regions);
  assert.ok(g.ok); assert.equal(g.maxTech, 1);
});

test('der gezeigte Weg führt durch alle vier Schritte, egal wie langsam getippt wird', () => {
  for (const second of ['tap', 'glider']) { // 'tap' = zweites Tippen kam zu spät für einen Doppeltipp
    const c = new Uint8Array(N * N), seen = [];
    const at = () => { const s = introStep(c); if (seen.at(-1) !== s) seen.push(s); };
    const play = (i, kind) => { const m = introMove(c, i, kind); assert.ok(m?.set, `Feld ${i} ${kind}`); c[i] = m.set; at(); };
    const fill = () => openCrosses(c).forEach((i) => { c[i] = 1; });
    at(); assert.equal(introMove(c, 7, 'tap'), null, 'vor dem ersten Schirm reagiert nur sein Feld');
    play(1, 'tap'); assert.equal(c[1], 1, 'erstes Tippen setzt ein ×, wie im Spiel'); play(1, second); assert.equal(c[1], 2);
    assert.equal(introMove(c, 1, second), null, 'noch ein Tippen auf den Schirm schadet nicht');
    // Schritt 2: die × in der Spalte setzt der Spieler selbst, durch Ziehen oder einzelnes Tippen; erst dann füllt das Spiel den Rest
    assert.deepEqual(OWN_CROSSES, [5, 9, 13]); assert.equal(introStep(c), 2);
    for (const i of OWN_CROSSES) { assert.equal(introStep(c), 2); play(i, second === 'tap' ? 'tap' : 'paint'); assert.equal(c[i], 1); }
    assert.equal(introStep(c), 3);
    fill(); assert.deepEqual([4, 5, 6, 7].filter((i) => !c[i]), [7], 'in der hellen Reihe ist genau ein Feld frei');
    for (const i of [7, 8, 14]) { play(i, 'tap'); assert.equal(c[i], 1); play(i, second); assert.equal(c[i], 2); fill(); }
    assert.deepEqual(seen, [1, 2, 3, 4, 5]); assert.equal(INTRO_STEPS, 4); assert.ok(solved(c));
  }
});

test('auf jedes × gibt es eine Antwort: Schirm oder Grund', () => {
  const c = new Uint8Array(N * N); c[1] = 2; openCrosses(c).forEach((i) => { c[i] = 1; });
  for (const i of FIELDS) if (c[i] === 1) assert.ok(introMove(c, i, 'tap').why, `Feld ${i}`);
});

test('egal was man tippt: nie ein falscher Schirm, nie eine Sackgasse', () => {
  const rnd = mulberry32(42);
  for (let run = 0; run < 3000; run++) {
    const c = new Uint8Array(N * N);
    let k = 0;
    for (; k < 4000 && !solved(c); k++) {
      const i = Math.floor(rnd() * N * N), m = introMove(c, i, ['tap', 'glider', 'paint'][Math.floor(rnd() * 3)]);
      if (m?.set) c[i] = m.set; else if (m) assert.ok(['touch', 'row', 'col', 'zone', 'dead'].includes(m.why));
      for (const f of FIELDS) assert.ok(c[f] !== 2 || isSolution(f), 'falscher Schirm steht');
      if (introStep(c) >= 3) openCrosses(c).forEach((f) => { c[f] = 1; });
    }
    assert.ok(solved(c), `Lauf ${run} bleibt hängen`);
  }
});

test('altes 5×5-Tutorial gilt nicht als neuer Erster Flug', () => {
  assert.ok(isIntro(P));
  assert.ok(!isIntro({ n: 5, tutorial: true })); assert.ok(!isIntro({ n: 4 })); assert.ok(!isIntro(undefined));
});

test('die ersten Rätsel sind 5×5, eindeutig und leicht', () => {
  for (let seed = 1; seed <= 120; seed++) for (const landings of [1, 2, 3]) {
    const p = generateFirstFlight(landings, seed * 7919);
    assert.equal(p.n, 5); assert.equal(p.regions.length, 25);
    assert.deepEqual(solutions(5, p.regions), [Array.from(p.solution)]);
    assert.ok(p.grade.maxTech <= (landings < 3 ? 1 : 2), `Technik ${p.grade.maxTech} bei ${landings} Landungen`);
  }
});

const crewAt = (landings, seed = 1) => { const c = cleanCrew({ order: [] }), r = mulberry32(seed); for (let l = 1; l <= landings; l++) draw(c, l, r); return c; };

test('Crew: Tempo, zufällige Reihenfolge, nichts verfällt', () => {
  assert.equal(JOIN_AT.length, PILOTS.length); assert.equal(JOIN_AT[0], 1);
  assert.ok(JOIN_AT.every((at, k) => !k || at - JOIN_AT[k - 1] >= 3));
  const c = cleanCrew({ order: [] }), rnd = mulberry32(5);
  for (let l = 1; l <= 90; l++) {
    const nx = nextPilot(c, l - 1), before = joined(c).length, p = draw(c, l, rnd);
    assert.equal(!!p, JOIN_AT.includes(l), `Landung ${l}`); assert.equal(joined(c).length, before + (p ? 1 : 0));
    if (nx) assert.equal(nx.left === 1, !!p); else assert.equal(p, null);
    if (nx) assert.ok(nx.done >= 0 && nx.done < 1);
  }
  assert.equal(new Set(c.order).size, PILOTS.length); assert.equal(nextPilot(c, 90), null);
  assert.ok(new Set(Array.from({ length: 60 }, (_, s) => crewAt(1, s * 991).order[0])).size >= 6, 'der erste ist nicht immer derselbe');
});

test('Besatzung eines Bretts: je Rätsel fest, voll, ohne Doppelte, der Mensch hat einen Platz', () => {
  for (const n of [4, 5, 8, 12]) for (const landings of [0, 1, 9, 99]) {
    const crew = crewAt(landings), o = { crew, seed: 11 * n, rng: mulberry32 }, a = lineup(n, o);
    assert.equal(a.length, n); assert.deepEqual(a, lineup(n, o));
    const ids = a.filter((m) => m.pilot).map((m) => m.pilot.id);
    assert.equal(new Set(ids).size, ids.length); assert.equal(ids.length, Math.min(joined(crew).length, n - 1));
  }
  assert.equal(lineup(5, { crew: crewAt(1), seed: 3, guests: PILOTS, rng: mulberry32 }).filter((m) => m.pilot).length, 4);
});

test('kaputter oder alter Crew-Stand wird ganz, keiner geht verloren', () => {
  for (const x of [null, undefined, {}, { seen: 'x', off: 3 }, { order: [1, null, 'x'] }]) assert.deepEqual(cleanCrew(x), { seen: [], order: [] });
  // Stand von thermikdoku.de (feste Reihenfolge, schnelleres Tempo, Pausen): alle bleiben, der nächste kommt nach neuem Tempo
  const alt = cleanCrew({ seen: ['mochi', 'pip', 'fenn', 'kiko'], off: ['pip'] }, 8);
  assert.deepEqual(alt.order, ['mochi', 'pip', 'fenn', 'kiko']); assert.equal(draw(alt, 9), null); assert.equal(nextPilot(alt, 8).left, 17);
  // Lange vor der Crew gespielt: alle, die zustehen, bis auf einen; der kommt mit der nächsten Landung
  const treu = cleanCrew(null, 50, mulberry32(3));
  assert.equal(treu.order.length, 6); assert.equal(nextPilot(treu, 50).left, 1); assert.ok(draw(treu, 51)); assert.equal(draw(treu, 52), null);
  assert.deepEqual(cleanCrew(treu, 52), treu);
});

test('Bilder da und offline verfügbar', () => {
  const sw = read('sw.js');
  for (const p of PILOTS) {
    assert.ok(fs.statSync(new URL(pilotSrc(p), root)).size > 2000, p.id);
    assert.ok(sw.includes(`'${pilotSrc(p)}'`), `${p.id} fehlt in sw.js`);
  }
  for (const f of ['js/crew.js', 'js/tutorial.js']) assert.ok(sw.includes(`'${f}'`), f);
});

test('Texte in allen 20 Sprachen, gleiche Platzhalter wie deutsch', () => {
  const files = fs.readdirSync(new URL('i18n/', root)).filter((f) => f.endsWith('.json'));
  assert.equal(files.length, 20);
  const de = JSON.parse(read('i18n/de.json')), holes = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
  const keys = Object.keys(de).filter((k) => /^(tut|crew)\./.test(k));
  assert.ok(keys.length >= 10);
  for (const f of files) {
    const d = JSON.parse(read(`i18n/${f}`));
    for (const k of keys) { assert.ok(d[k]?.trim(), `${f}: ${k}`); assert.equal(holes(d[k]), holes(de[k]), `${f}: ${k}`); }
    assert.ok(!('tut.s5' in d) && !('tut.welcome' in d), `${f}: alter Text`);
    // keine Textwand: kein Schritt länger als 100 Zeichen
    for (const k of ['tut.s1', 'tut.s2', 'tut.s3', 'tut.s4']) assert.ok(d[k].length <= 100, `${f}: ${k} hat ${d[k].length} Zeichen`);
  }
});
