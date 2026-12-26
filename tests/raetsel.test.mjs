// Rätsel-Erzeugung: Meer und große leichte Bretter. Aufruf: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateForDifficulty, generateStorm, STORMS, gradePuzzle, solve, DIFFICULTIES } from '../js/puzzle.js';
import { encode, decode } from '../js/post.js';

const biggest = (p) => { const c = Array(p.n).fill(0); for (const g of p.regions) c[g]++; return Math.max(...c) / (p.n * p.n); };
const many = (d, opts, k) => Array.from({ length: k }, (_, i) => generateForDifficulty(d, 11 + i * 313, opts));
const plain = (list) => list.filter((p) => !p.pattern);
const sound = (p) => {
  const s = solve(p.regions, p.n, 2);
  assert.equal(s.length, 1); assert.deepEqual(Array.from(p.solution), s[0]);
  assert.ok(gradePuzzle(p.n, p.regions).ok);
};

test('Meer: eindeutig, ohne Raten, passende Stufe, eine Zone deutlich größer', () => {
  for (const d of ['schwer', 'experte']) {
    const sea = plain(many(d, { sea: true }, 30)), flat = plain(many(d, { sea: false }, 30));
    for (const p of sea) { sound(p); assert.ok(p.grade.maxTech >= DIFFICULTIES[d].minTech); }
    const avg = (l) => l.reduce((a, p) => a + biggest(p), 0) / l.length;
    assert.ok(avg(sea) > avg(flat) + 0.05, `${d}: ${avg(sea)} / ${avg(flat)}`);
  }
});
test('Großes leichtes Brett: 9×9 oder 10×10, höchstens Technik 2, geteilt wieder „mittel“', () => {
  const big = plain(many('mittel', { big: true }, 20));
  assert.ok(big.length > 8);
  for (const p of big) {
    sound(p); assert.ok(p.n === 9 || p.n === 10); assert.ok(p.grade.maxTech <= 2);
    assert.equal(p.difficulty, 'mittel'); assert.equal(decode(encode(p)).difficulty, 'mittel');
  }
});
test('Mittel mischt: meist klein, ab und zu groß', () => {
  const k = many('mittel', {}, 200).filter((p) => p.n > 7).length;
  assert.ok(k >= 8 && k <= 45, `${k} von 200`);
});
test('Gewitterflug: eindeutig, ohne Raten, gleiche Stufe, deutlich härter als sonst', () => {
  const mean = (l) => l.reduce((a, p) => a + p.grade.score, 0) / l.length;
  for (const [d, k] of [['mittel', 25], ['schwer', 25], ['experte', 6]]) {
    const storm = Array.from({ length: k }, (_, i) => generateStorm(d, 5 + i * 131));
    for (const p of storm) {
      sound(p); assert.equal(p.difficulty, d); assert.ok(p.grade.score <= STORMS[d].max);
      assert.equal(decode(encode(p)).difficulty, d);
    }
    assert.ok(mean(storm) > 1.6 * mean(many(d, {}, k)), `${d}: ${mean(storm)}`);
  }
});
