// Flugbuch: Ränge, Schmuckstücke zum Freispielen und die Farbwelten. Aufruf: node --test tests/*.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  RANKS, RANK_NAMES, PATH, LEGEND_STEP, rankAt, rankXp, UNLOCK_RANK, ITEMS, KINDS, BASE, GIFT, LAST_REWARD,
  rewards, cleanRang, owns, using, grant, openChest, thank,
} from '../js/rang.js';
import { PALETTES, LOOKS, PATTERNS, SHAPES, SPARKS, icon, iconUrl, iconsUrl, worldOf, patternLayer } from '../js/schmuck.js';

const root = new URL('../', import.meta.url);
const read = (f) => fs.readFileSync(new URL(f, root), 'utf8');
const fresh = () => cleanRang(null);

test('Ränge: Grenzen, Namen mit Stufen und die endlosen Ränge danach', () => {
  assert.equal(rankAt(0).lvl, 1);
  assert.equal(rankAt(119).lvl, 1);
  assert.equal(rankAt(120).lvl, 2);
  assert.equal(RANKS.length, PATH.length + 1);
  for (let i = 1; i < RANKS.length; i++) assert.ok(RANKS[i] > RANKS[i - 1], `Rang ${i + 1}: Punkte steigen`);
  RANKS.forEach((xp, i) => { assert.equal(rankAt(xp).lvl, i + 1); assert.equal(rankXp(i + 1), xp); });
  const top = RANKS.at(-1), n = RANKS.length;
  assert.deepEqual([rankAt(top + LEGEND_STEP - 1).lvl, rankAt(top + LEGEND_STEP).lvl, rankAt(top + 3 * LEGEND_STEP).lvl], [n, n + 1, n + 3]);
  for (let l = 1; l < 40; l++) { assert.equal(rankAt(rankXp(l)).lvl, l); assert.equal(rankAt(rankXp(l + 1) - 1).lvl, l); }
  const r = rankAt(350);
  assert.deepEqual([r.from, r.to, r.frac], [250, 450, 0.5]);
  for (const bad of [-5, NaN, undefined, 'x']) assert.equal(rankAt(bad).lvl, 1);
  // Der Name hängt wie früher an den Punkten. Jeder Name beginnt genau an einer Ranggrenze und zählt dann seine Stufen.
  assert.equal(RANK_NAMES.length, 9);
  RANK_NAMES.forEach((xp, i) => {
    assert.ok(RANKS.includes(xp), `Name ${i} beginnt an einer Ranggrenze`);
    assert.deepEqual([rankAt(xp).name, rankAt(xp).extra], [i, 0]);
    if (i) assert.equal(rankAt(xp - 1).name, i - 1);
  });
  assert.deepEqual([rankAt(120).name, rankAt(120).extra], [0, 1], 'Flugschüler II');
  assert.deepEqual([rankAt(2500).name, rankAt(2500).extra], [3, 2], 'Streckenflieger III');
  assert.deepEqual([rankAt(top + 3 * LEGEND_STEP).name, rankAt(top + 3 * LEGEND_STEP).extra], [8, n + 3 - rankAt(21000).lvl], 'der Name bleibt der letzte, die Stufe zählt weiter');
});

test('Freischaltungen: nie später als früher, wer etwas offen hatte, behält es', () => {
  // Punkte, ab denen Stufen, Modi und Extras vor dem Flugbuch offen waren
  const before = { leicht: 0, mittel: 250, schwer: 700, experte: 1500, ohnetipps: 3000, zeitflug: 3000, wolkenflug: 5500, expedition: 9000, gegenwind: 14000 };
  assert.deepEqual(Object.keys(UNLOCK_RANK).sort(), Object.keys(before).sort());
  for (const [k, xp] of Object.entries(before)) assert.ok(rankXp(UNLOCK_RANK[k]) <= xp, `${k}: ab ${rankXp(UNLOCK_RANK[k])} statt ${xp}`);
  // die Reihenfolge der Stufen bleibt
  const order = ['leicht', 'mittel', 'schwer', 'experte', 'wolkenflug', 'expedition', 'gegenwind'].map((k) => UNLOCK_RANK[k]);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test('Jeder Rang ab 2 bringt genau eine Sache, alles lässt sich erspielen', () => {
  assert.deepEqual(rewards(1), []);
  assert.equal(LAST_REWARD, RANKS.length);
  for (let l = 2; l <= LAST_REWARD; l++) assert.equal(rewards(l).length, 1, `Rang ${l}`);
  assert.deepEqual(rewards(LAST_REWARD + 1), []);
  assert.deepEqual(rewards(2), [{ type: 'item', id: 'pal:sorbet' }], 'der erste Aufstieg kommt früh und bringt gleich etwas zum Aussuchen');
  assert.deepEqual(rewards(3), [{ type: 'unlock', key: 'mittel' }]);
  // nie mehr als drei Ränge hintereinander ohne etwas zum Aussuchen oder ohne etwas zum Spielen
  const kinds = []; for (let l = 2; l <= UNLOCK_RANK.gegenwind; l++) kinds.push(rewards(l)[0].type);
  assert.doesNotMatch(kinds.join(','), /(unlock,){3}|(item,){3}/);
  // jedes Schmuckstück und jede Freischaltung steht bei genau einem Rang
  const all = [];
  for (let l = 1; l <= 60; l++) all.push(...rewards(l).map((w) => w.id || w.key));
  assert.deepEqual([...all].sort(), [...ITEMS.map((x) => x.id), ...Object.keys(UNLOCK_RANK).filter((k) => k !== 'leicht')].sort());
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
  const a = grant(R, 120);
  assert.deepEqual([a.from, a.to], [1, 2]);
  assert.deepEqual([a.fixed, a.items], [[], [{ type: 'item', id: 'pal:sorbet', lvl: 2 }]]);
  // das Schmuckstück liegt in der Truhe: noch nicht neu, noch nicht benutzbar
  assert.deepEqual([R.due, R.fresh, R.news], [['pal:sorbet'], [], false]);
  assert.ok(!owns(R, 'pal:sorbet', 2), 'nichts wird versteckt freigeschaltet');
  R.use.pal = 'pal:sorbet';
  assert.equal(using(R, 'pal', 2), 'pal:bonbon');
  assert.deepEqual(openChest(R), [{ type: 'item', id: 'pal:sorbet' }]);
  assert.deepEqual([R.due, R.fresh, R.news], [[], ['pal:sorbet'], true]);
  assert.ok(owns(R, 'pal:sorbet', 2));
  assert.equal(using(R, 'pal', 2), 'pal:sorbet');
  assert.deepEqual(openChest(R), [], 'eine leere Truhe gibt es nicht');
  assert.equal(grant(R, 200), null, 'nichts doppelt');
  const m = grant(R, 250);
  assert.deepEqual([m.fixed, m.items], [[{ type: 'unlock', key: 'mittel', lvl: 3 }], []]);
  const b = grant(R, rankXp(7)); // vier Ränge auf einmal
  assert.deepEqual(b.fixed.map((w) => [w.key, w.lvl]), [['schwer', 5], ['experte', 7]]);
  assert.deepEqual(b.items.map((w) => w.id), ['sky:tag', 'fx:sterne']);
  assert.equal(R.got, 7);
  // die Truhe wartet (ein Tier kam im selben Flug) und der nächste Flug bringt noch etwas dazu: alles kommt zusammen heraus
  grant(R, rankXp(8));
  assert.deepEqual(openChest(R).map((w) => w.id), ['sky:tag', 'fx:sterne', 'sky:nacht']);
  const c = grant(fresh(), rankXp(40));
  assert.equal(c.items.length, ITEMS.length, 'ein alter Spielstand bekommt alles auf einmal');
  const R2 = fresh(); grant(R2, rankXp(LAST_REWARD));
  const d = grant(R2, rankXp(LAST_REWARD + 1));
  assert.deepEqual([d.fixed, d.items], [[], []]);
});

test('Besitz und Anlegen: nur was erspielt ist, sonst das Gewohnte', () => {
  const R = fresh();
  for (const k of KINDS) { assert.ok(owns(R, BASE[k], 1)); assert.equal(using(R, k, 1), BASE[k]); }
  assert.ok(!owns(R, 'pal:sorbet', 1) && owns(R, 'pal:sorbet', 2));
  for (const x of ITEMS) { assert.ok(!owns(R, x.id, x.at - 1), x.id); assert.ok(owns(R, x.id, x.at), x.id); }
  assert.ok(!owns(R, 'gibt:esnicht', 99, true));
  const lag = ITEMS.find((x) => x.id === 'pal:lagune').at;
  R.use.pal = 'pal:lagune';
  assert.equal(using(R, 'pal', lag - 1), 'pal:bonbon');
  assert.equal(using(R, 'pal', lag), 'pal:lagune');
  // „Immer Tag“ aus den alten Einstellungen bleibt auch vor seinem Rang
  const alt = fresh(); alt.own.push('sky:tag'); alt.use.sky = 'sky:tag';
  assert.equal(using(alt, 'sky', 1), 'sky:tag');
  assert.ok(!grant(alt, rankXp(6)).items.some((w) => w.id === 'sky:tag'), 'was schon gehört, kommt nicht noch einmal aus der Truhe');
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
  // lag Regenbogen gerade in der wartenden Truhe, kommt es als Dankeschön und nicht noch einmal aus der Truhe
  const wartet = fresh(); grant(wartet, rankXp(at));
  assert.ok(wartet.due.includes(GIFT) && !owns(wartet, GIFT, at));
  assert.deepEqual(thank(wartet, at), { type: 'item', id: GIFT, lvl: at });
  assert.ok(!wartet.due.includes(GIFT));
  const spaet = fresh();
  assert.equal(thank(spaet, at), null, 'wer es schon erspielt hat, bekommt keine leere Truhe');
});

test('Spielstand: kaputte und fremde Werte werden sauber', () => {
  assert.deepEqual(fresh(), { got: 1, own: [], use: { ...BASE }, fresh: [], news: false, gift: false, due: [] });
  const R = cleanRang({ got: -3, tail: 4, chests: 2, own: ['pal:nordlicht', 'pal:nordlicht', 'x:y', 7], gold: 3, use: { sky: 'pal:sorbet', pal: 'pal:lagune', fx: 5 }, fresh: 'nein', news: 1, gift: 'ja', due: ['fx:herzen', 'fx:herzen', 'quatsch'] });
  assert.deepEqual(R, { got: 1, own: ['pal:nordlicht'], use: { sky: 'sky:auto', pal: 'pal:lagune', fx: 'fx:funken' }, fresh: [], news: true, gift: true, due: ['fx:herzen'] });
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

test('Schmuck-Truhe: eine für alle Schmuckstücke eines Aufstiegs, auch nach einer Tier-Truhe', () => {
  assert.equal(iconsUrl(['fx:herzen']), iconUrl('fx:herzen'));
  const two = decodeURIComponent(iconsUrl(['sky:tag', 'pal:lagune']).slice('data:image/svg+xml,'.length));
  assert.match(two, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 136 64">/);
  // eigene Namen je Bildchen: keine id doppelt, jeder Verweis hat sein Ziel
  const ids = [...two.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  for (const m of two.matchAll(/url\(#([^)]+)\)/g)) assert.ok(ids.includes(m[1]), m[1]);
  const js = read('js/game.js');
  assert.match(js, /showRankUp\(after, w\?\.up\);/, 'die Schmuck-Truhe kommt auch nach einer Tier-Truhe');
  assert.match(js, /xp\.pilot \? showParty\(xp\.pilot, show\) : chestWaits\(xp\) \? showPrizes\(takeChest\(\), show\) : show\(\)/, 'die wartende Truhe geht nach dem nächsten Flug auf');
  assert.equal(js.match(/chestWaits\(xp\) \? showPrizes\(takeChest\(\), show\)/g).length, 2, 'auch nach einem Zeitflug');
  assert.doesNotMatch(js, /quick/, 'keine Truhen hintereinander');
});
