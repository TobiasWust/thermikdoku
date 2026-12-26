// Flugbuch: Ränge, Schmuckstücke zum Freispielen und die Farbwelten. Aufruf: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  RANKS, LEGEND_STEP, rankAt, rankXp, UNLOCK_RANK, ITEMS, KINDS, BASE, GIFT, LAST_REWARD,
  rewards, cleanRang, owns, using, grant, thank,
} from '../js/rang.js';
import { PALETTES, LOOKS, PATTERNS, SHAPES, SPARKS, icon, iconUrl, worldOf, patternLayer } from '../js/schmuck.js';

const root = new URL('../', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, root), 'utf8');
const fresh = () => cleanRang(null);

test('Ränge: Grenzen, Namen und die endlosen Legenden-Ränge', () => {
  assert.equal(rankAt(0).lvl, 1);
  assert.equal(rankAt(249).lvl, 1);
  assert.equal(rankAt(250).lvl, 2);
  RANKS.forEach((xp, i) => { assert.equal(rankAt(xp).lvl, i + 1); assert.equal(rankAt(xp).name, i); assert.equal(rankXp(i + 1), xp); });
  const top = RANKS.at(-1);
  assert.deepEqual([rankAt(top + LEGEND_STEP - 1).lvl, rankAt(top + LEGEND_STEP).lvl, rankAt(top + 3 * LEGEND_STEP).lvl], [9, 10, 12]);
  assert.equal(rankAt(top + 3 * LEGEND_STEP).name, 8, 'der Name bleibt der letzte');
  assert.equal(rankAt(top + 3 * LEGEND_STEP).extra, 3);
  for (let l = 1; l < 30; l++) { assert.equal(rankAt(rankXp(l)).lvl, l); assert.equal(rankAt(rankXp(l + 1) - 1).lvl, l); }
  const r = rankAt(475);
  assert.deepEqual([r.from, r.to, r.frac], [250, 700, 0.5]);
  for (const bad of [-5, NaN, undefined, 'x']) assert.equal(rankAt(bad).lvl, 1);
});

test('Freischaltungen wie bisher: Das Flugbuch macht keine Stufe früher oder später auf', () => {
  assert.deepEqual(UNLOCK_RANK, { leicht: 1, mittel: 2, schwer: 3, experte: 4, ohnetipps: 5, zeitflug: 5, wolkenflug: 6, expedition: 7, gegenwind: 8 });
});

test('Jeder Rang von 2 bis 13 bringt etwas, alles lässt sich erspielen', () => {
  assert.deepEqual(rewards(1), []);
  assert.equal(LAST_REWARD, 13);
  for (let l = 2; l <= LAST_REWARD; l++) {
    assert.ok(rewards(l).length > 0, `Rang ${l}`);
    assert.ok(rewards(l).some((w) => w.type === 'item'), `Rang ${l}: etwas zum Aussuchen`);
  }
  assert.deepEqual(rewards(LAST_REWARD + 1), []);
  assert.deepEqual(rewards(2), [{ type: 'unlock', key: 'mittel' }, { type: 'item', id: 'sky:tag' }, { type: 'item', id: 'pal:sorbet' }]);
  assert.deepEqual(rewards(5).map((w) => w.type), ['unlock', 'unlock', 'item']);
  // jedes Schmuckstück steht bei genau einem Rang
  const all = [];
  for (let l = 1; l <= 40; l++) all.push(...rewards(l).filter((w) => w.type === 'item').map((w) => w.id));
  assert.deepEqual([...all].sort(), ITEMS.map((x) => x.id).sort());
});

test('Schmuckstücke: nur Aussehen, jedes an einem Rang, genau ein Dankeschön', () => {
  assert.equal(new Set(ITEMS.map((x) => x.id)).size, ITEMS.length);
  for (const x of ITEMS) {
    assert.ok(KINDS.includes(x.kind), x.id);
    assert.equal(x.id.split(':')[0], x.kind);
    assert.ok(Number.isInteger(x.at) && x.at >= 2, `${x.id}: Rang`);
    assert.deepEqual(Object.keys(x).filter((k) => !['id', 'kind', 'at', 'gift'].includes(k)), [], `${x.id}: kein Kauf, keine Truhe`);
  }
  for (const k of KINDS) assert.ok(ITEMS.filter((x) => x.kind === k).length >= 3, `${k}: Auswahl`);
  assert.deepEqual(ITEMS.filter((x) => x.gift).map((x) => x.id), [GIFT]);
  assert.equal(GIFT, 'pal:regenbogen');
});

test('Aufstieg: Freischaltungen sofort, Schmuckstücke für die Truhe', () => {
  const R = fresh();
  assert.equal(grant(R, 100), null, 'ohne neuen Rang gibt es nichts');
  const a = grant(R, 250);
  assert.deepEqual([a.from, a.to], [1, 2]);
  assert.deepEqual(a.fixed, [{ type: 'unlock', key: 'mittel', lvl: 2 }]);
  assert.deepEqual(a.items, [{ type: 'item', id: 'sky:tag', lvl: 2 }, { type: 'item', id: 'pal:sorbet', lvl: 2 }]);
  assert.ok(R.news);
  assert.deepEqual(R.fresh, ['sky:tag', 'pal:sorbet']);
  assert.equal(grant(R, 300), null, 'nichts doppelt');
  const b = grant(R, rankXp(5)); // drei Ränge auf einmal
  assert.deepEqual(b.fixed.map((w) => [w.type, w.lvl]), [['unlock', 3], ['unlock', 4], ['unlock', 5], ['unlock', 5]]);
  assert.deepEqual(b.items.map((w) => w.id), ['sky:nacht', 'fx:sterne', 'pal:zuckerwatte', 'fx:herzen']);
  assert.equal(R.got, 5);
  const c = grant(fresh(), rankXp(30));
  assert.equal(c.items.length, ITEMS.length, 'ein alter Spielstand bekommt alles auf einmal');
  const R2 = fresh(); grant(R2, rankXp(13));
  const d = grant(R2, rankXp(14));
  assert.deepEqual([d.fixed, d.items], [[], []]);
});

test('Besitz und Anlegen: nur was erspielt ist, sonst das Gewohnte', () => {
  const R = fresh();
  for (const k of KINDS) { assert.ok(owns(R, BASE[k], 1)); assert.equal(using(R, k, 1), BASE[k]); }
  assert.ok(!owns(R, 'sky:tag', 1) && owns(R, 'sky:tag', 2));
  for (const x of ITEMS) { assert.ok(!owns(R, x.id, x.at - 1), x.id); assert.ok(owns(R, x.id, x.at), x.id); }
  assert.ok(!owns(R, 'gibt:esnicht', 99, true));
  R.use.pal = 'pal:lagune';
  assert.equal(using(R, 'pal', 5), 'pal:bonbon');
  assert.equal(using(R, 'pal', 6), 'pal:lagune');
  // „Immer Tag“ aus den alten Einstellungen bleibt auch unter Rang 2
  const alt = fresh(); alt.own.push('sky:tag'); alt.use.sky = 'sky:tag';
  assert.equal(using(alt, 'sky', 1), 'sky:tag');
  assert.ok(!grant(alt, 250).items.some((w) => w.id === 'sky:tag'), 'was schon gehört, kommt nicht noch einmal aus der Truhe');
});

test('Dankeschön für „Werbung entfernen“: Regenbogen sofort, einmal überreicht, ohne Kauf erspielbar', () => {
  const at = ITEMS.find((x) => x.id === GIFT).at;
  const R = fresh();
  assert.ok(!owns(R, GIFT, at - 1) && owns(R, GIFT, at - 1, true) && owns(R, GIFT, at), 'mit Kauf sofort, ohne Kauf mit dem Rang');
  for (const x of ITEMS) if (x.id !== GIFT) assert.equal(owns(R, x.id, 1, true), false, `${x.id}: der Kauf schaltet sonst nichts frei`);
  assert.deepEqual(thank(R, 3), { type: 'item', id: GIFT, lvl: 3 });
  assert.ok(R.gift && R.news && R.fresh.includes(GIFT));
  assert.equal(thank(R, 3), null, 'kein zweites Mal');
  R.use.pal = GIFT;
  assert.equal(using(R, 'pal', 3, true), GIFT);
  assert.equal(using(R, 'pal', 3, false), 'pal:bonbon', 'Kauf erstattet: zurück zum Gewohnten, bis der Rang es bringt');
  assert.ok(!grant(R, rankXp(at), { noAds: true }).items.some((w) => w.id === GIFT), 'beim Rang nicht noch einmal');
  const spaet = fresh();
  assert.equal(thank(spaet, at), null, 'wer es schon erspielt hat, bekommt keine leere Truhe');
});

test('Spielstand: kaputte und fremde Werte werden sauber', () => {
  assert.deepEqual(fresh(), { got: 1, own: [], use: { ...BASE }, fresh: [], news: false, gift: false });
  const R = cleanRang({ got: -3, tail: 4, chests: 2, own: ['pal:nordlicht', 'pal:nordlicht', 'x:y', 7], gold: 3, use: { sky: 'pal:sorbet', pal: 'pal:lagune', fx: 5 }, fresh: 'nein', news: 1, gift: 'ja' });
  assert.deepEqual(R, { got: 1, own: ['pal:nordlicht'], use: { sky: 'sky:auto', pal: 'pal:lagune', fx: 'fx:funken' }, fresh: [], news: true, gift: true });
  assert.deepEqual(cleanRang(JSON.parse(JSON.stringify(R))), R);
});

// ---------- Aussehen ----------
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const INK = rgb('#2b3a55'), DIM = [20, 28, 58];
const night = (c) => c.map((v, i) => v * 0.88 + DIM[i] * 0.12); // 12 % Nachtschleier, siehe css/style.css (--dim)
const contrast = (c) => (lum(c) + 0.05) / (lum(INK) + 0.05);
const lab = (c) => {
  const [R, G, B] = c.map(lin), f = (v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116);
  const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), y = f(R * 0.2126 + G * 0.7152 + B * 0.0722), z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
};
const dE = (a, b) => Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));

const onWhite = (c) => 1.05 / (lum(c) + 0.05);

test('Farbwelten: eigenes Muster je Welt, Zonenfarbe verrät die Welt', () => {
  const css = read('css/style.css'), used = new Set();
  for (const [name, look] of Object.entries(LOOKS)) {
    assert.ok(PALETTES[name], name);
    assert.ok(PATTERNS[look.pattern], `${name}: Muster ${look.pattern}`);
    assert.ok(!used.has(look.pattern), `${name}: Muster ${look.pattern} doppelt`); used.add(look.pattern);
    assert.match(patternLayer(name), /^url\("data:image\/svg\+xml,[^"]+"\) 0 0 \/ [\d.]+% [\d.]+%$/, name);
    if (look.dark) assert.match(css, new RegExp(`\\.board\\[data-world="${name}"\\] \\.x \\{ color: #fff`), `${name}: helle Kreuze`);
  }
  assert.equal(LOOKS.bonbon, undefined, 'die gewohnte Welt bleibt glatt');
  assert.equal(patternLayer('bonbon'), 'none');
  // keine Farbe in zwei Welten, sonst wäre die Welt eines gespeicherten Rätsels nicht eindeutig
  const all = Object.values(PALETTES).flat();
  assert.equal(new Set(all).size, all.length);
  for (const [name, list] of Object.entries(PALETTES)) for (const hex of list) assert.equal(worldOf(hex), name);
  assert.equal(worldOf('#123456'), null);
  assert.match(read('index.html'), /id="i-x"[^>]*><path[^>]*stroke="currentColor"/, 'das Kreuz nimmt die Farbe der Welt an');
});

test('Farbwelten: 12 Farben, Tinte überall lesbar (auch nachts), Zonen unterscheidbar', () => {
  const css = read('css/style.css');
  assert.match(css, /\[data-daytime="nacht"\] \.cell \{ --dim: linear-gradient\(rgba\(20, 28, 58, \.12\)/, 'der Nachtschleier, mit dem hier gerechnet wird');
  for (const [name, list] of Object.entries(PALETTES)) {
    assert.equal(list.length, 12, name);
    assert.equal(new Set(list).size, 12, name);
    for (const hex of list) {
      assert.match(hex, /^#[0-9a-f]{6}$/, `${name} ${hex}`);
      // helle Welten: Tinte lesbar, auch nachts. Dunkle Welt: Weiß lesbar (der Nachtschleier macht sie nur dunkler).
      if (LOOKS[name]?.dark) assert.ok(onWhite(rgb(hex)) >= 4.5, `${name} ${hex}: Weiß nur ${onWhite(rgb(hex)).toFixed(2)}:1`);
      else assert.ok(contrast(night(rgb(hex))) >= 4.5, `${name} ${hex}: Tinte nachts nur ${contrast(night(rgb(hex))).toFixed(2)}:1`);
    }
    // Farben, die das Spiel nebeneinander setzt (mindestens zwei Plätze Abstand im Kreis), sind klar verschieden
    for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) {
      const d = Math.min(j - i, 12 - (j - i)), e = dE(rgb(list[i]), rgb(list[j]));
      assert.ok(e >= 9, `${name}: ${list[i]} und ${list[j]} sind sich zu ähnlich (ΔE ${e.toFixed(1)})`);
      // Maßstab ist die gewohnte Bonbon-Palette (12,5); neue Farbwelten müssen deutlich darüber liegen
      if (d >= 2) assert.ok(e >= (name === 'bonbon' ? 12 : 18), `${name}: ${list[i]} und ${list[j]} (Abstand ${d}) zu ähnlich (ΔE ${e.toFixed(1)})`);
    }
  }
});

test('Zu jedem Schmuckstück gibt es Aussehen, Bildchen und Namen', () => {
  const de = JSON.parse(read('i18n/de.json')), en = JSON.parse(read('i18n/en.json'));
  const SKY = { auto: 'settings.sky.auto', tag: 'settings.sky.day', nacht: 'settings.sky.night' };
  for (const id of [...Object.values(BASE), ...ITEMS.map((x) => x.id)]) {
    const [kind, name] = id.split(':');
    if (kind === 'pal') assert.ok(PALETTES[name], id);
    if (kind === 'fx') { assert.ok(SHAPES[name], id); assert.ok(SPARKS[name]?.length >= 4, id); }
    const svg = icon(id);
    assert.match(svg, /^<svg [^>]*viewBox="0 0 64 64"/, id);
    assert.ok(!/undefined|NaN/.test(svg), `${id}: Bildchen unvollständig`);
    assert.ok(iconUrl(id).startsWith('data:image/svg+xml,'));
    const key = kind === 'sky' ? SKY[name] || `sky.${name}` : `${kind}.${name}`;
    for (const d of [de, en]) assert.ok(d[key], `${key} fehlt`);
  }
  assert.equal(Object.keys(PALETTES).length, ITEMS.filter((x) => x.kind === 'pal').length + 1);
});

test('Kein eigener Kauf: Das Flugbuch steht nicht im Store, die neuen Dateien sind offline dabei', () => {
  const store = JSON.parse(read('store.json')), game = read('js/game.js');
  assert.equal(store.products, undefined, 'kein Kauf außer „Werbung entfernen“');
  assert.ok(!/products:/.test(game.slice(game.indexOf('Kit.init('), game.indexOf('Kit.init(') + 2500)));
  const sw = read('sw.js');
  for (const f of ['js/rang.js', 'js/schmuck.js']) assert.ok(sw.includes(`'${f}'`), `${f} fehlt in sw.js`);
  // Die Einstellung „Himmel“ ist ins Flugbuch gezogen
  assert.ok(!/addSkySetting\(/.test(game));
});
