// Verschickte Rätsel. Aufruf: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { encode, decode, linkFor, arrivalFrom } from '../js/post.js';
import { generateForDifficulty } from '../js/puzzle.js';
import { qr } from '../js/qr.js';

const shape = (r) => { const m = new Map(); return Array.from(r, (x) => { if (!m.has(x)) m.set(x, m.size); return m.get(x); }).join(); };
const puzzles = ['leicht', 'mittel', 'schwer', 'experte', 'expedition'].flatMap((d) => [1, 2, 3, 4].map((s) => [d, generateForDifficulty(d, s * 77)]));

test('hin und zurück: gleiches Rätsel, gleiche Lösung, passende Stufe', () => {
  for (const [d, p] of puzzles) {
    const code = encode(p), q = decode(code);
    assert.ok(q, code); assert.equal(q.n, p.n); assert.equal(shape(q.regions), shape(p.regions));
    assert.deepEqual(q.solution, Array.from(p.solution)); assert.equal(encode(q), code);
    if (p.n !== 6) assert.equal(q.difficulty, d);
  }
});
test('Link übersteht den Kurzlink (höchstens 60 Zeichen aus a–z, 0–9, _) und kommt auf allen Wegen an', () => {
  const word = (v, max) => String(v || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, max); // wie go.mjs
  for (const [, p] of puzzles) {
    const c = new URL(linkFor(p)).searchParams.get('c'), code = encode(p);
    assert.equal(word(c, 60), c);
    assert.equal(encode(arrivalFrom({ link: `dev.wust.thermikdoku://p/${code}` })), code);
    assert.equal(encode(arrivalFrom({ referrer: `utm_source=friend&utm_medium=referral&utm_campaign=${c}` })), code);
    assert.equal(encode(arrivalFrom({ search: `?raetsel=${code}` })), code);
  }
});
test('Unsinn und Verändertes werden abgewiesen', () => {
  const code = encode(puzzles[8][1]);
  for (const x of ['', null, '8', '8zzz', 'x'.repeat(40), code + 'a', code.slice(0, -1), `4${'0'.repeat(5)}`, '__proto__', `8${'0'.repeat(22)}`, `8${'z'.repeat(22)}`]) assert.equal(decode(x), null, String(x));
  let ok = 0;
  for (let i = 1; i < code.length; i++) if (decode(code.slice(0, i) + (code[i] === 'a' ? 'b' : 'a') + code.slice(i + 1))) ok++;
  assert.ok(ok <= 2, `${ok} veränderte Codes angenommen`);
  assert.equal(arrivalFrom({ referrer: `utm_source=instagram&utm_campaign=p_${code}` }), null);
  assert.equal(arrivalFrom({ link: 'dev.wust.thermikdoku://open' }), null);
});
test('QR-Code: richtige Größe je Länge', () => {
  assert.equal(qr('a').size, 21); assert.equal(qr('x'.repeat(119)).size, 45); assert.throws(() => qr('x'.repeat(300)));
});
