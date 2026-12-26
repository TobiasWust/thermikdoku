// Erster Flug, sanfter Start, Crew und alte Spielstände. Aufruf: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { TUTORIAL_PUZZLE as P, INTRO_STEPS, isIntro, isSolution, introStep, introMove, openCrosses } from '../js/tutorial.js';
import { gradePuzzle, generateFirstFlight, mulberry32 } from '../js/puzzle.js';
import { PILOTS, pilotSrc, cleanCrew, joined, nextPilot, joinedNow, lineup, HUMAN } from '../js/crew.js';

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

test('der gezeigte Weg führt durch alle drei Schritte, egal wie langsam getippt wird', () => {
  for (const second of ['tap', 'glider']) { // 'tap' = zweites Tippen kam zu spät für einen Doppeltipp
    const c = new Uint8Array(N * N), seen = [];
    const at = () => { const s = introStep(c); if (seen.at(-1) !== s) seen.push(s); };
    const play = (i, kind) => { const m = introMove(c, i, kind); assert.ok(m?.set, `Feld ${i} ${kind}`); c[i] = m.set; at(); };
    const fill = () => openCrosses(c).forEach((i) => { c[i] = 1; });
    at(); play(1, 'tap'); assert.equal(c[1], 2, 'ein einziges Tippen genügt');
    assert.equal(introMove(c, 1, second), null, 'zweites Tippen auf den Schirm schadet nicht');
    fill(); assert.deepEqual([4, 5, 6, 7].filter((i) => !c[i]), [7], 'in der hellen Reihe ist genau ein Feld frei');
    for (const i of [7, 8, 14]) { play(i, 'tap'); assert.equal(c[i], 1); play(i, second); assert.equal(c[i], 2); fill(); }
    assert.deepEqual(seen, [1, 2, 3, 4]); assert.equal(INTRO_STEPS, 3); assert.ok(solved(c));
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
      if (introStep(c) >= 2) openCrosses(c).forEach((f) => { c[f] = 1; });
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

test('Crew: Reihenfolge, nächster Pilot, nichts verfällt', () => {
  assert.equal(joined(0).length, 0); assert.equal(joinedNow(1).id, 'mochi');
  assert.ok(PILOTS.every((p, k) => !k || p.at > PILOTS[k - 1].at));
  for (let l = 0; l < 60; l++) {
    assert.ok(joined(l + 1).length >= joined(l).length);
    const nx = nextPilot(l);
    if (nx) { assert.equal(joinedNow(l + nx.left), nx.pilot); assert.ok(nx.left > 0 && nx.from <= l); } else assert.equal(joined(l).length, PILOTS.length);
  }
  assert.equal(new Set(PILOTS.map((p) => p.id)).size, PILOTS.length);
});

test('Besatzung eines Bretts: je Rätsel fest, voll, ohne Doppelte, Pausen und Gäste zählen', () => {
  for (const n of [4, 5, 8, 12]) for (const landings of [0, 1, 7, 99]) {
    const o = { crew: cleanCrew({}), landings, seed: 11 * n, rng: mulberry32 }, a = lineup(n, o);
    assert.equal(a.length, n); assert.deepEqual(a, lineup(n, o));
    const ids = a.filter((m) => m.pilot).map((m) => m.pilot.id);
    assert.equal(new Set(ids).size, ids.length);
    const animals = Math.min(joined(landings).length, n - 1);
    assert.equal(a.filter((m) => !m.pilot).length, n - animals, 'ein fester Platz für den Menschen, sonst nur auffüllen');
    const ohne = lineup(n, { ...o, crew: cleanCrew({ off: [HUMAN.id] }) });
    assert.equal(ohne.filter((m) => !m.pilot).length, Math.max(0, n - joined(landings).length), 'abgewählt: nur Tiere, wenn genug da sind');
  }
  const crew = cleanCrew({ off: ['mochi'] });
  assert.ok(!lineup(12, { crew, landings: 99, seed: 3, rng: mulberry32 }).some((m) => m.pilot?.id === 'mochi'));
  assert.equal(lineup(5, { crew, landings: 1, seed: 3, guests: PILOTS, rng: mulberry32 }).filter((m) => m.pilot).length, 4);
});

test('kaputter oder alter Crew-Stand wird ganz', () => {
  const leer = { seen: [], off: [] };
  for (const x of [null, undefined, {}, { seen: 'x', off: 3 }, { off: [1, null] }, { night: true, tried: true }]) assert.deepEqual(cleanCrew(x), leer);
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
  assert.ok(keys.length >= 17);
  for (const f of files) {
    const d = JSON.parse(read(`i18n/${f}`));
    for (const k of keys) { assert.ok(d[k]?.trim(), `${f}: ${k}`); assert.equal(holes(d[k]), holes(de[k]), `${f}: ${k}`); }
    assert.ok(!('tut.s4' in d) && !('tut.welcome' in d), `${f}: alter Text`);
    // keine Textwand: kein Schritt länger als 100 Zeichen
    for (const k of ['tut.s1', 'tut.s2', 'tut.s3']) assert.ok(d[k].length <= 100, `${f}: ${k} hat ${d[k].length} Zeichen`);
  }
});
