// Zeichnet Karten als reines Vektor-SVG (Einheit: mm). Keine Filter, keine Kachelmuster: Die würde Chromium im PDF in Pixel umwandeln.
import { mulberry32 } from './puzzle.js';

const f = (v) => (Math.round(v * 100) / 100).toString();
export const path = (d, a) => `<path d="${d}" ${Object.entries(a).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`;

// ---------- Farben ----------
export const PALETTEN = {
  winter: { papier: '#f8f6ef', hoehe: '#d5dbdf', tinte: '#26344d', leise: '#66748a', rot: '#d9483b', gelb: '#f3c64a', himmel: '#dfeaf1' },
  fruehling: { papier: '#faf7ea', hoehe: '#dcdcc0', tinte: '#26344d', leise: '#66748a', rot: '#d9483b', gelb: '#f3c64a', himmel: '#e2eee0' },
  sommer: { papier: '#fbf6e6', hoehe: '#e6d9b8', tinte: '#26344d', leise: '#6b7389', rot: '#d9483b', gelb: '#f3c64a', himmel: '#dcebf2' },
  herbst: { papier: '#fbf4e6', hoehe: '#e8d3ba', tinte: '#26344d', leise: '#6f7286', rot: '#cc4a2f', gelb: '#eeb93c', himmel: '#f1e4d3' },
  sw: { papier: '#ffffff', hoehe: '#dedede', tinte: '#000000', leise: '#4a4a4a', rot: '#6a6a6a', gelb: '#ffffff', himmel: '#f1f1f1' },
};
// Zwölf Landschaften: Farbton, Zeichenfarbe, Grauton für Schwarzweiß, Familie des Zeichens
export const LAND = [
  { art: 'wald', ton: '#cfe3bd', stift: '#5b8a54', grau: '#d2d2d2', fam: 'form' },
  { art: 'wiese', ton: '#e9efb9', stift: '#93a04a', grau: '#ffffff', fam: 'halm' },
  { art: 'see', ton: '#c5e1ef', stift: '#4f93b8', grau: '#e6e6e6', fam: 'welle' },
  { art: 'geroell', ton: '#e6ddd0', stift: '#94806a', grau: '#f6f6f6', fam: 'punkt' },
  { art: 'acker', ton: '#f6d9a8', stift: '#bb8a3c', grau: '#ebebeb', fam: 'strich' },
  { art: 'obst', ton: '#f6c9b8', stift: '#c26f56', grau: '#ffffff', fam: 'punkt' },
  { art: 'moor', ton: '#bfe6d6', stift: '#4a9a80', grau: '#d8d8d8', fam: 'halm' },
  { art: 'fels', ton: '#d6d2e6', stift: '#7a71a3', grau: '#f4f4f4', fam: 'form' },
  { art: 'wein', ton: '#ecc7dc', stift: '#ab6190', grau: '#e8e8e8', fam: 'strich' },
  { art: 'dorf', ton: '#fbe9a0', stift: '#b8952c', grau: '#fcfcfc', fam: 'form' },
  { art: 'heide', ton: '#dcc4ec', stift: '#8d63ad', grau: '#d5d5d5', fam: 'halm' },
  { art: 'eis', ton: '#e6eef6', stift: '#7d9fc2', grau: '#f9f9f9', fam: 'welle' },
];

// ---------- Weiche Verschiebung: Alle Linien wackeln gemeinsam, darum passen Grenzen und Felder weiter genau ----------
function wackler(rng, amp, laenge) {
  const w = Array.from({ length: 6 }, () => [rng() * 6.28, (0.5 + rng()) * 6.28 / laenge, (0.5 + rng()) * 6.28 / laenge * (rng() < 0.5 ? -1 : 1)]);
  const s = (k, x, y) => Math.sin(w[k][0] + w[k][1] * x + w[k][2] * y);
  return (x, y) => [x + amp * (s(0, x, y) + s(1, x, y) + s(2, x, y)) / 2, y + amp * (s(3, x, y) + s(4, x, y) + s(5, x, y)) / 2];
}
const linie = (pts, zu = false) => {
  if (pts.length < 3) return `M${pts.map((p) => p.map(f).join(' ')).join('L')}`;
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (zu) {
    const s = mid(pts[pts.length - 1], pts[0]);
    return `M${f(s[0])} ${f(s[1])}` + pts.map((p, i) => { const m = mid(p, pts[(i + 1) % pts.length]); return `Q${f(p[0])} ${f(p[1])} ${f(m[0])} ${f(m[1])}`; }).join('') + 'Z';
  }
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length - 1; i++) { const e = i === pts.length - 2 ? pts[i + 1] : mid(pts[i], pts[i + 1]); d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f(e[0])} ${f(e[1])}`; }
  return d;
};

// ---------- Höhenlinien ----------
export function gelaende(seed, b, h) {
  const rng = mulberry32(seed);
  const huegel = Array.from({ length: Math.round(8 + b * h / 5000) }, () => ({ x: (rng() * 1.2 - 0.1) * b, y: (rng() * 1.2 - 0.1) * h, s: 14 + rng() * 34, a: (rng() < 0.72 ? 1 : -0.7) * (0.5 + rng()), e: 0.6 + rng() * 0.8 }));
  const wk = wackler(rng, 5, 60);
  return (x0, y0) => { const [x, y] = wk(x0, y0); let z = 0; for (const g of huegel) z += g.a * Math.exp(-((x - g.x) ** 2 * g.e + (y - g.y) ** 2 / g.e) / (2 * g.s * g.s)); return z; };
}
export function hoehenlinien(H, x0, y0, b, h, stufe = 0.16, s = 2.2) {
  const nx = Math.ceil(b / s), ny = Math.ceil(h / s), z = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) z.push(H(x0 + i * s, y0 + j * s));
  const Z = (i, j) => z[j * (nx + 1) + i], out = [];
  for (let L = -12; L <= 24; L++) {
    const lev = L * stufe + 0.013, seg = new Map();
    const add = (a, c) => { for (const [p, q] of [[a, c], [c, a]]) { if (!seg.has(p.k)) seg.set(p.k, { p, n: [] }); seg.get(p.k).n.push(q.k); } };
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = [[i, j, i + 1, j], [i + 1, j, i + 1, j + 1], [i, j + 1, i + 1, j + 1], [i, j, i, j + 1]], pts = [];
      for (const [a, c, d, e] of k) { const u = Z(a, c), v = Z(d, e); if ((u > lev) !== (v > lev)) { const t = (lev - u) / (v - u); pts.push({ k: `${a},${c},${d},${e}`, xy: [x0 + (a + (d - a) * t) * s, y0 + (c + (e - c) * t) * s] }); } }
      if (pts.length === 2) add(pts[0], pts[1]);
      else if (pts.length === 4) { add(pts[0], pts[3]); add(pts[1], pts[2]); }
    }
    const weg = new Set();
    const lauf = (start) => { const pts = []; let k = start; while (k && !weg.has(k)) { weg.add(k); const e = seg.get(k); pts.push(e.p.xy); k = e.n.find((q) => !weg.has(q)); } return pts; };
    for (const [k, e] of seg) if (e.n.length === 1 && !weg.has(k)) { const p = lauf(k); if (p.length > 3) out.push({ d: linie(p), dick: L % 5 === 0 }); }
    for (const k of seg.keys()) if (!weg.has(k)) { const p = lauf(k); if (p.length > 5) out.push({ d: linie(p, true), dick: L % 5 === 0 }); }
  }
  return out;
}
export const zeichneHoehen = (linien, farbe, dick = 1) => ['', 1].map((g) => path(linien.filter((l) => l.dick === !!g).map((l) => l.d).join(''), { fill: 'none', stroke: farbe, 'stroke-width': (g ? 0.42 : 0.2) * dick, 'stroke-linecap': 'round' })).join('');

// ---------- Zonengrenzen: Ketten zwischen Knoten, an Ecken gerundet ----------
function ketten(n, regions) {
  const R = (r, c) => (r < 0 || c < 0 || r >= n || c >= n ? -1 : regions[r * n + c]);
  const kn = new Map(), key = (r, c) => r * (n + 1) + c;
  const kante = (a, b, z1, z2) => { for (const [p, q] of [[a, b], [b, a]]) { if (!kn.has(p)) kn.set(p, []); kn.get(p).push({ zu: q, z: [z1, z2] }); } };
  for (let r = 0; r <= n; r++) for (let c = 0; c <= n; c++) {
    if (c < n && R(r - 1, c) !== R(r, c)) kante(key(r, c), key(r, c + 1), R(r - 1, c), R(r, c));
    if (r < n && R(r, c - 1) !== R(r, c)) kante(key(r, c), key(r + 1, c), R(r, c - 1), R(r, c));
  }
  const used = new Set(), out = [];
  const ek = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const lauf = (a, e) => {
    const ns = [a]; let von = a, k = e;
    for (;;) { used.add(ek(von, k.zu)); ns.push(k.zu); const da = kn.get(k.zu); if (da.length !== 2 || k.zu === a) break; const next = da.find((q) => !used.has(ek(k.zu, q.zu))); if (!next) break; von = k.zu; k = next; }
    out.push({ ns: ns.map((q) => [q % (n + 1), Math.floor(q / (n + 1))]), z: e.z, zu: ns[0] === ns[ns.length - 1] });
  };
  for (const [k, es] of kn) if (es.length !== 2) for (const e of es) if (!used.has(ek(k, e.zu))) lauf(k, e);
  for (const [k, es] of kn) for (const e of es) if (!used.has(ek(k, e.zu))) lauf(k, e);
  return out;
}
// Kette in Feldmaßen → dichte Punktfolge mit runden Ecken
function rund(ns, zu, r) {
  const pts = [], N = ns.length, at = (i) => ns[zu ? (i + N - 1) % (N - 1) : i];
  const last = zu ? N - 1 : N;
  for (let i = 0; i < last; i++) {
    const p = at(i);
    if (!zu && (i === 0 || i === N - 1)) { pts.push(p); continue; }
    const a = at(i - 1), b = at(i + 1), gerade = (a[0] === b[0]) || (a[1] === b[1]);
    if (gerade) { pts.push(p); continue; }
    const v = [a[0] - p[0], a[1] - p[1]], w = [b[0] - p[0], b[1] - p[1]];
    for (const t of [0, 0.25, 0.5, 0.75, 1]) { const A = (1 - t) ** 2, C = t * t; pts.push([p[0] + r * (A * v[0] + C * w[0]), p[1] + r * (A * v[1] + C * w[1])]); }
  }
  if (zu) pts.push(pts[0]);
  const dicht = [];
  for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], m = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) * 5)); for (let k = 0; k < m; k++) dicht.push([a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m]); }
  dicht.push(pts[pts.length - 1]);
  return dicht;
}

// ---------- Landschaft je Zone so verteilen, dass Nachbarn sich in Zeichen, Farbe und Grauton unterscheiden ----------
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const abstand = (a, b) => { const [x, y] = [rgb(a), rgb(b)]; return Math.hypot(...x.map((v, i) => v - y[i])); };
export function verteile(n, regions, seed, sw = false) {
  const rng = mulberry32(seed), nb = new Set();
  for (let i = 0; i < n * n; i++) for (const j of [i % n < n - 1 ? i + 1 : -1, i + n < n * n ? i + n : -1]) if (j > 0 && regions[i] !== regions[j]) nb.add([regions[i], regions[j]].sort((a, b) => a - b).join());
  const paare = [...nb].map((s) => s.split(',').map(Number));
  let best = null;
  const ids = LAND.map((_, i) => i);
  for (let t = 0; t < 3000; t++) {
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    let k = 0;
    for (const [a, b] of paare) { const A = LAND[ids[a]], B = LAND[ids[b]]; if (A.fam === B.fam) k += 60; k += sw ? Math.max(0, 16 - Math.abs(rgb(A.grau)[0] - rgb(B.grau)[0])) * 8 : Math.max(0, 75 - abstand(A.ton, B.ton)) ** 1.3; }
    if (!best || k < best.k) best = { k, z: ids.slice(0, n) };
  }
  return best.z;
}

// ---------- Kartenzeichen (Strichzeichnung um 0,0; Größe s) ----------
const Z = {
  wald: (x, y, s) => `M${f(x)} ${f(y - s)}l${f(-s * .62)} ${f(s * 1.35)}h${f(s * 1.24)}ZM${f(x)} ${f(y + s * .35)}v${f(s * .5)}`,
  wiese: (x, y, s) => `M${f(x)} ${f(y + s * .5)}v${f(-s)}M${f(x - s * .15)} ${f(y + s * .5)}q${f(-s * .1)} ${f(-s * .5)} ${f(-s * .5)} ${f(-s * .7)}M${f(x + s * .15)} ${f(y + s * .5)}q${f(s * .1)} ${f(-s * .5)} ${f(s * .5)} ${f(-s * .7)}`,
  see: (x, y, s) => [-.42, .42].map((k) => `M${f(x - s * 1.1 + k * s * .6)} ${f(y + k * s)}q${f(s * .37)} ${f(-s * .42)} ${f(s * .73)} 0t${f(s * .73)} 0t${f(s * .73)} 0`).join(''),
  geroell: (x, y, s, r) => Array.from({ length: 5 }, () => `M${f(x + (r() - .5) * s * 2.4)} ${f(y + (r() - .5) * s * 2)}h.01`).join(''),
  acker: (x, y, s) => [-1, 0, 1].map((k) => `M${f(x - s * .8 + k * s * .55)} ${f(y + s * .7)}l${f(s * .8)} ${f(-s * 1.3)}`).join(''),
  obst: (x, y, s) => `M${f(x - s * .55)} ${f(y)}a${f(s * .55)} ${f(s * .55)} 0 1 0 ${f(s * 1.1)} 0a${f(s * .55)} ${f(s * .55)} 0 1 0 ${f(-s * 1.1)} 0`,
  moor: (x, y, s) => `M${f(x - s)} ${f(y + s * .4)}h${f(s * 2)}M${f(x - s * .5)} ${f(y + s * .85)}h${f(s)}M${f(x)} ${f(y + s * .1)}v${f(-s * .8)}M${f(x - s * .4)} ${f(y + s * .1)}l${f(-s * .2)} ${f(-s * .55)}M${f(x + s * .4)} ${f(y + s * .1)}l${f(s * .2)} ${f(-s * .55)}`,
  fels: (x, y, s) => `M${f(x - s)} ${f(y + s * .6)}l${f(s * .7)} ${f(-s * 1.2)}l${f(s * .45)} ${f(s * .65)}l${f(s * .3)} ${f(-s * .35)}l${f(s * .55)} ${f(s * .9)}M${f(x - s * .3)} ${f(y - s * .6)}l${f(-s * .05)} ${f(s * .75)}`,
  wein: (x, y, s) => [-.7, 0, .7].map((k) => `M${f(x + k * s)} ${f(y - s * .6)}v${f(s * 1.2)}M${f(x + k * s - s * .18)} ${f(y - s * .3)}h${f(s * .36)}M${f(x + k * s - s * .18)} ${f(y + s * .15)}h${f(s * .36)}`).join(''),
  dorf: (x, y, s) => `M${f(x - s * .6)} ${f(y + s * .6)}v${f(-s * .7)}l${f(s * .6)} ${f(-s * .55)}l${f(s * .6)} ${f(s * .55)}v${f(s * .7)}Z`,
  heide: (x, y, s) => `M${f(x - s * .5)} ${f(y - s * .45)}l${f(s * .5)} ${f(s * .8)}l${f(s * .5)} ${f(-s * .8)}`,
  eis: (x, y, s) => `M${f(x - s)} ${f(y + s * .2)}l${f(s * .5)} ${f(-s * .5)}l${f(s * .5)} ${f(s * .5)}l${f(s * .5)} ${f(-s * .5)}l${f(s * .5)} ${f(s * .5)}`,
};

// ---------- Schirm und Kreuz ----------
export function schirm(x, y, s, pal) {
  const p = (d, a) => path(d, a), k = (v) => f(v * s);
  const kappe = `M${k(-1)} ${k(-.12)}C${k(-.86)} ${k(-.95)} ${k(.86)} ${k(-.95)} ${k(1)} ${k(-.12)}C${k(.72)} ${k(-.36)} ${k(.46)} ${k(-.4)} ${k(.3)} ${k(-.28)}C${k(.14)} ${k(-.42)} ${k(-.14)} ${k(-.42)} ${k(-.3)} ${k(-.28)}C${k(-.46)} ${k(-.4)} ${k(-.72)} ${k(-.36)} ${k(-1)} ${k(-.12)}Z`;
  const bahn = `M${k(-.3)} ${k(-.28)}C${k(-.34)} ${k(-.5)} ${k(-.28)} ${k(-.66)} ${k(-.2)} ${k(-.73)}H${k(.2)}C${k(.28)} ${k(-.66)} ${k(.34)} ${k(-.5)} ${k(.3)} ${k(-.28)}C${k(.14)} ${k(-.42)} ${k(-.14)} ${k(-.42)} ${k(-.3)} ${k(-.28)}Z`;
  const w = f(Math.max(.16, .1 * s));
  return `<g transform="translate(${f(x)} ${f(y)})">${p(`M${k(-.94)} ${k(-.14)}L${k(-.12)} ${k(.55)}M${k(.94)} ${k(-.14)}L${k(.12)} ${k(.55)}M${k(-.3)} ${k(-.28)}L${k(-.06)} ${k(.5)}M${k(.3)} ${k(-.28)}L${k(.06)} ${k(.5)}`, { fill: 'none', stroke: pal.tinte, 'stroke-width': f(Math.max(.1, .055 * s)) })}`
    + p(kappe, { fill: pal.rot, stroke: pal.tinte, 'stroke-width': w, 'stroke-linejoin': 'round' }) + p(bahn, { fill: pal.gelb, stroke: pal.tinte, 'stroke-width': f(Math.max(.1, .06 * s)), 'stroke-linejoin': 'round' })
    + `<circle cx="0" cy="${k(.52)}" r="${k(.17)}" fill="${pal.tinte}"/>` + p(`M${k(-.17)} ${k(.86)}C${k(-.2)} ${k(.6)} ${k(.2)} ${k(.6)} ${k(.17)} ${k(.86)}Z`, { fill: pal.tinte }) + '</g>';
}
export const kreuz = (x, y, s, farbe) => path(`M${f(x - s)} ${f(y - s * .9)}L${f(x + s)} ${f(y + s)}M${f(x + s * .95)} ${f(y - s)}L${f(x - s)} ${f(y + s * .9)}`, { fill: 'none', stroke: farbe, 'stroke-width': f(s * .3), 'stroke-linecap': 'round' });

// ---------- Eine Rätselkarte ----------
let zaehler = 0;
export function karte({ p, x, y, groesse, pal, sw, hoehen = null, schirme = [], kreuze = [], schlicht = false, marken = false, zeiger = null }) {
  const { n, regions } = p, z = groesse / n, seed = p.colorSeed >>> 0, rng = mulberry32(seed ^ 0x77), id = `k${++zaehler}`;
  const land = verteile(n, Array.from(regions), seed, sw), wk0 = wackler(mulberry32(seed ^ 0x3131), schlicht ? 0 : Math.min(.42, z * 0.026), z * 3.2);
  // Am Außenrand nur wenig wackeln, damit der Kartenrahmen frei bleibt
  const wk = (a, b) => { const e = Math.max(.25, Math.min(1, Math.min(a - x, b - y, x + groesse - a, y + groesse - b) / z)), [c, d] = wk0(a, b); return [a + (c - a) * e, b + (d - b) * e]; };
  const pt = ([cx, cy]) => wk(x + cx * z, y + cy * z);
  const ks = ketten(n, regions).map((k) => ({ ...k, d: linie(rund(k.ns, k.zu, schlicht ? .12 : .2).map(pt)) }));
  // Füllflächen aus denselben Ketten: Reihenfolge und Richtung suchen
  const flaeche = (g) => {
    const rest = ks.filter((k) => k.z.includes(g)).map((k) => rund(k.ns, k.zu, schlicht ? .12 : .2)), eq = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 1e-6;
    let d = '';
    while (rest.length) {
      let ring = rest.pop();
      while (!eq(ring[0], ring[ring.length - 1])) {
        const e = ring[ring.length - 1], i = rest.findIndex((q) => eq(q[0], e) || eq(q[q.length - 1], e));
        if (i < 0) break;
        const [q] = rest.splice(i, 1); ring = ring.concat((eq(q[0], e) ? q : q.reverse()).slice(1));
      }
      d += `M${ring.map((q) => pt(q).map(f).join(' ')).join('L')}Z`;
    }
    return d;
  };
  const fl = Array.from({ length: n }, (_, g) => flaeche(g)), ton = (g) => (sw ? LAND[land[g]].grau : LAND[land[g]].ton), stift = (g) => (sw ? '#5e5e5e' : LAND[land[g]].stift);
  let s = '<g>';
  fl.forEach((d, g) => { s += path(d, { fill: ton(g), 'fill-rule': 'evenodd', stroke: ton(g), 'stroke-width': .15 }); });
  if (hoehen) s += `<clipPath id="${id}"><rect x="${f(x)}" y="${f(y)}" width="${f(groesse)}" height="${f(groesse)}"/></clipPath><g clip-path="url(#${id})">${zeichneHoehen(hoehen, sw ? '#d2d2d2' : '#ffffff', sw ? 1 : 1.5)}</g>`;
  if (!schlicht) {
    // Uferlinie: ein feiner zweiter Rand, wie auf alten Karten
    const b1 = Math.min(1.5, z * .085);
    fl.forEach((d, g) => {
      s += `<clipPath id="${id}z${g}"><path d="${d}" clip-rule="evenodd"/></clipPath><g clip-path="url(#${id}z${g})">${path(d, { fill: 'none', stroke: stift(g), 'stroke-width': f(b1 * 2 + .44), 'stroke-linejoin': 'round' })}${path(d, { fill: 'none', stroke: ton(g), 'stroke-width': f(b1 * 2), 'stroke-linejoin': 'round' })}</g>`;
    });
    // Zeichen am Feldrand entlang, die Mitte bleibt frei zum Schreiben
    const gross = z > 17, orte = gross ? [[.22, .2], [.5, .17], [.79, .22], [.83, .5], [.78, .8], [.5, .84], [.21, .78], [.17, .5]] : [[.23, .22], [.77, .25], [.75, .78], [.25, .76]];
    const ms = Math.max(.72, Math.min(1.45, z * .075)) * (sw ? 1.12 : 1), sammeln = Array.from({ length: n }, () => '');
    for (let i = 0; i < n * n; i++) {
      const r = Math.floor(i / n), c = i % n, g = regions[i];
      orte.forEach(([a, b]) => {
        if (rng() < (gross ? .3 : .12)) return;
        const [mx, my] = pt([c + a + (rng() - .5) * .09, r + b + (rng() - .5) * .09]);
        sammeln[g] += Z[LAND[land[g]].art](mx, my, ms * (.88 + rng() * .3), rng);
      });
    }
    sammeln.forEach((d, g) => { s += path(d, { fill: 'none', stroke: stift(g), 'stroke-width': LAND[land[g]].art === 'geroell' ? f(ms * .42) : f(Math.max(.17, ms * .19)), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); });
  }
  // Felder
  let g = '';
  for (let i = 1; i < n; i++) { const a = [], b = []; for (let k = 0; k <= n * 3; k++) { a.push(pt([k / 3, i])); b.push(pt([i, k / 3])); } g += linie(a) + linie(b); }
  s += path(g, { fill: 'none', stroke: pal.tinte, 'stroke-opacity': 1, 'stroke-width': f(Math.max(.1, Math.min(.24, z * .014))) });
  // Zonengrenzen
  const dick = schlicht ? Math.max(.42, z * .085) : Math.max(.8, Math.min(1.35, z * .085));
  s += path(ks.map((k) => k.d).join(''), { fill: 'none', stroke: pal.tinte, 'stroke-width': f(dick), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const mitte = (i) => pt([(i % n) + .5, Math.floor(i / n) + .5]);
  for (const i of kreuze) s += kreuz(...mitte(i), z * .16, sw ? '#444444' : pal.leise);
  for (const i of schirme) { const [a, b] = mitte(i); s += schirm(a, b + z * .02, z * .36, pal); }
  if (zeiger != null) { const [a, b] = mitte(zeiger); s += `<circle cx="${f(a)}" cy="${f(b)}" r="${f(z * .47)}" fill="none" stroke="${pal.rot}" stroke-width="${f(z * .07)}"/>`; }
  s += '</g>';
  if (marken) { // Kartenrahmen mit A–J und 1–10
    const rb = marken, t = rb * .28;
    let w = '', sch = '';
    for (let i = 0; i < n; i++) {
      const a = x + i * z, b = y + i * z;
      if (i % 2) { for (const q of [y - rb, y + groesse + rb - t]) sch += `M${f(a)} ${f(q)}h${f(z)}v${f(t)}h${f(-z)}Z`; for (const q of [x - rb, x + groesse + rb - t]) sch += `M${f(q)} ${f(b)}v${f(z)}h${f(t)}v${f(-z)}Z`; }
      // Zweistellige Zahlen schmaler, sonst stößt die „10“ an den Kartenrand
      const T = (tx, ty, v) => `<text transform="translate(${f(tx)} ${f(ty + rb * .2)})${v > 9 ? ' scale(.7 1)' : ''}" text-anchor="middle">${v}</text>`, bu = String.fromCharCode(65 + i), m = (rb - t) * .56;
      w += T(a + z / 2, y - m, bu) + T(a + z / 2, y + groesse + m, bu) + T(x - m, b + z / 2, i + 1) + T(x + groesse + m, b + z / 2, i + 1);
    }
    s = `<rect x="${f(x - rb)}" y="${f(y - rb)}" width="${f(groesse + 2 * rb)}" height="${f(groesse + 2 * rb)}" fill="${pal.papier}"/>` + s
      + path(sch, { fill: pal.tinte }) + `<g fill="none" stroke="${pal.tinte}"><rect x="${f(x - rb)}" y="${f(y - rb)}" width="${f(groesse + 2 * rb)}" height="${f(groesse + 2 * rb)}" stroke-width=".45"/><rect x="${f(x - rb + t)}" y="${f(y - rb + t)}" width="${f(groesse + 2 * (rb - t))}" height="${f(groesse + 2 * (rb - t))}" stroke-width=".18"/></g>`
      + `<g font-family="Nunito, ui-rounded, system-ui, sans-serif" font-weight="800" font-size="${f(rb * .52)}" letter-spacing="-.03em" fill="${pal.tinte}">${w}</g>`;
  }
  return s;
}

// ---------- Schmuck ----------
// Schlaffer Windsack mit schlafendem Vogel; Fuß des Mastes bei (x, y), Höhe h
export function windsack(x, y, h, pal) {
  const k = (v) => f(v * h), st = { fill: 'none', stroke: pal.tinte, 'stroke-width': f(h * .022), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const kontur = [[-.27, -.86], [-.3, -.7], [-.275, -.55], [-.305, -.4], [-.27, -.24]], innen = [[-.05, -.86], [-.075, -.7], [-.055, -.55], [-.12, -.4], [-.11, -.22]];
  let sack = '';
  for (let i = 0; i < 4; i++) { const [a, b, c, d] = [kontur[i], kontur[i + 1], innen[i + 1], innen[i]]; sack += path(`M${a.map(k).join(' ')}Q${k((a[0] + b[0]) / 2 - .02)} ${k((a[1] + b[1]) / 2)} ${b.map(k).join(' ')}Q${k((b[0] + c[0]) / 2)} ${k(b[1] + .035)} ${c.map(k).join(' ')}Q${k((c[0] + d[0]) / 2 + .02)} ${k((c[1] + d[1]) / 2)} ${d.map(k).join(' ')}Q${k((a[0] + d[0]) / 2)} ${k(a[1] + .035)} ${a.map(k).join(' ')}Z`, { ...st, fill: i % 2 ? '#ffffff' : pal.rot, 'stroke-width': f(h * .017) }); }
  const vogel = `<g transform="translate(${k(.005)} ${k(-1.055)})">${path(`M${k(-.085)} ${k(.045)}C${k(-.095)} ${k(-.055)} ${k(.0)} ${k(-.085)} ${k(.045)} ${k(-.03)}L${k(.135)} ${k(.045)}L${k(.03)} ${k(.055)}Q${k(-.03)} ${k(.075)} ${k(-.085)} ${k(.045)}Z`, { ...st, fill: pal.gelb, 'stroke-width': f(h * .017) })}${path(`M${k(-.055)} ${k(-.012)}q${k(.014)} ${k(.016)} ${k(.028)} 0M${k(-.09)} ${k(.005)}l${k(-.035)} ${k(.014)}l${k(.038)} ${k(.01)}`, { ...st, 'stroke-width': f(h * .012) })}</g>`;
  return `<g transform="translate(${f(x)} ${f(y)})">${path(`M0 0V${k(-1)}`, { ...st, 'stroke-width': f(h * .032) })}${path(`M0 ${k(-.93)}H${k(-.05)}M0 ${k(-.8)}L${k(-.05)} ${k(-.86)}`, st)}${sack}${path(`M${k(-.28)} ${k(-.86)}a${k(.115)} ${k(.03)} 0 1 0 ${k(.23)} 0a${k(.115)} ${k(.03)} 0 1 0 ${k(-.23)} 0`, { ...st, fill: pal.papier, 'stroke-width': f(h * .017) })}${vogel}`
    + `<g font-family="ui-rounded, system-ui, sans-serif" font-weight="700" fill="${pal.leise}"><text x="${k(-.2)}" y="${k(-1.1)}" font-size="${k(.1)}">z</text><text x="${k(-.27)}" y="${k(-1.17)}" font-size="${k(.14)}">z</text></g>`
    + path(`M${k(-.13)} 0q${k(.03)} ${k(-.07)} ${k(.05)} 0m${k(.03)} 0q${k(.03)} ${k(-.1)} ${k(.06)} 0m${k(.05)} 0q${k(.03)} ${k(-.07)} ${k(.05)} 0M${k(-.42)} 0H${k(.36)}`, { ...st, 'stroke-width': f(h * .017) }) + '</g>';
}
// Thermik: Wolke, darunter drei aufsteigende Pfeile
export function thermik(x, y, s, pal) {
  const k = (v) => f(v * s), st = { fill: 'none', stroke: pal.tinte, 'stroke-width': f(Math.max(.25, s * .055)), 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const pfeil = (a, u, l) => `M${k(a)} ${k(u)}q${k(-.16)} ${k(-l / 4)} 0 ${k(-l / 2)}t0 ${k(-l / 2)}m${k(-.13)} ${k(.17)}l${k(.13)} ${k(-.17)}l${k(.15)} ${k(.13)}`;
  return `<g transform="translate(${f(x)} ${f(y)})">${path(pfeil(-.5, 1.45, .82) + pfeil(.02, 1.75, 1.12) + pfeil(.54, 1.45, .82), { ...st, stroke: pal.rot })}`
    + path(`M${k(-.8)} ${k(.3)}C${k(-1.15)} ${k(.3)} ${k(-1.15)} ${k(-.12)} ${k(-.78)} ${k(-.12)}C${k(-.75)} ${k(-.5)} ${k(-.25)} ${k(-.62)} ${k(-.05)} ${k(-.34)}C${k(.2)} ${k(-.62)} ${k(.68)} ${k(-.45)} ${k(.66)} ${k(-.12)}C${k(1.08)} ${k(-.14)} ${k(1.1)} ${k(.3)} ${k(.78)} ${k(.3)}Z`, { ...st, fill: '#ffffff' }) + '</g>';
}
export function kompass(x, y, r, pal) {
  const k = (v) => f(v * r); let d = '', e = '';
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, u = [Math.sin(a), -Math.cos(a)], l = [Math.sin(a - .785) * .24, -Math.cos(a - .785) * .24], q = [Math.sin(a + .785) * .24, -Math.cos(a + .785) * .24]; d += `M0 0L${l.map(k).join(' ')}L${u.map(k).join(' ')}Z`; e += `M0 0L${q.map(k).join(' ')}L${u.map(k).join(' ')}Z`; }
  return `<g transform="translate(${f(x)} ${f(y)})"><circle r="${k(.62)}" fill="none" stroke="${pal.leise}" stroke-width=".2"/><circle r="${k(.68)}" fill="none" stroke="${pal.leise}" stroke-width=".2"/>${path(d, { fill: pal.tinte, stroke: pal.tinte, 'stroke-width': .2, 'stroke-linejoin': 'round' })}${path(e, { fill: '#ffffff', stroke: pal.tinte, 'stroke-width': .2, 'stroke-linejoin': 'round' })}<text y="${k(-1.14)}" text-anchor="middle" font-family="Nunito, ui-rounded, system-ui, sans-serif" font-weight="700" font-size="${k(.42)}" fill="${pal.tinte}">N</text></g>`;
}
