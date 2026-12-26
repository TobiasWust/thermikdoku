import fs from 'node:fs';
const [file, a, b] = process.argv.slice(2);
const ev = JSON.parse(fs.readFileSync(file));
let t0 = Infinity; for (const e of ev) if (e.ts && e.ph !== 'M' && e.ts < t0) t0 = e.ts;
const A = t0 + a * 1e6, B = t0 + b * 1e6, by = {};
for (const e of ev) { if (e.name !== 'RasterTask' || e.ph !== 'X' || e.ts < A || e.ts > B) continue; const l = e.args?.tileData?.layerId; (by[l] ||= []).push((e.ts - t0) / 1e6); }
const rows = Object.entries(by).sort((x, y) => y[1].length - x[1].length);
console.log('Ebenen mit Raster-Aufträgen:', rows.length, '| Aufträge:', rows.reduce((s, r) => s + r[1].length, 0));
const hist = {}; for (const [, l] of rows) hist[l.length] = (hist[l.length] || 0) + 1;
console.log('Aufträge je Ebene → Anzahl Ebenen:', JSON.stringify(hist));
for (const [l, ts] of rows.slice(0, 8)) console.log(`Ebene ${l}: ${ts.length}× von ${ts[0].toFixed(2)} bis ${ts.at(-1).toFixed(2)} s`);
const sec = {}; for (const [, ts] of rows) for (const t of ts) sec[t.toFixed(1)] = (sec[t.toFixed(1)] || 0) + 1;
console.log('je 0,1 s:', Object.entries(sec).sort((x, y) => x[0] - y[0]).map(([s, n]) => `${s}:${n}`).join(' '));
