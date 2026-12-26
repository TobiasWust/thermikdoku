// Kennzahlen eines Zeitfensters aus einer Aufzeichnung: node kurz.mjs <trace> <von> <bis> [name]
import fs from 'node:fs';
const [file, a, b, label = ''] = process.argv.slice(2);
const ev = JSON.parse(fs.readFileSync(file));
const names = {};
for (const e of ev) if (e.ph === 'M' && e.name === 'thread_name') names[`${e.pid}:${e.tid}`] = e.args.name;
// Beginn: nicht das allererste Ereignis, einzelne tragen einen viel älteren Zeitstempel (dann läge alles außerhalb des Fensters)
const tss = ev.filter((e) => e.ts && e.ph !== 'M').map((e) => e.ts).sort((x, y) => x - y); const t0 = tss[Math.floor(tss.length * 0.0005)];
const A = t0 + a * 1e6, B = t0 + b * 1e6;
const begins = new Map(), frames = [];
for (const e of ev) { if (e.name !== 'PipelineReporter') continue; const k = `${e.pid}:${e.id2?.local || e.id}`; if (e.ph === 'b') begins.set(k, e); else if (e.ph === 'e') { const s = begins.get(k); if (s) { frames.push({ e: e.ts, st: s.args?.frame_reporter?.state || '' }); begins.delete(k); } } }
const inw = frames.filter((f) => f.e >= A && f.e < B);
const shown = inw.filter((f) => /PRESENTED/.test(f.st)).map((f) => f.e).sort((x, y) => x - y);
const gaps = shown.slice(1).map((t, i) => (t - shown[i]) / 1000);
let raster = 0, gpu = 0, main = 0; const rl = new Set();
for (const e of ev) { if (e.ph !== 'X' || e.ts < A || e.ts >= B) continue;
  if (e.name === 'RasterTask') { raster++; rl.add(e.args?.tileData?.layerId); }
  const th = names[`${e.pid}:${e.tid}`] || '';
  if (/InProcGpuThread|CrGpuMain/.test(th) && e.name === 'GpuChannel::ExecuteDeferredRequest') gpu += e.dur || 0;
  if (th === 'CrRendererMain' && e.name === 'Paint') main += e.dur || 0; }
const secs = b - a;
console.log(`${label.padEnd(18)} gezeigt ${String(shown.length).padStart(3)} (${(shown.length / secs).toFixed(0)}/s), verworfen ${String(inw.filter((f) => /DROPPED/.test(f.st)).length).padStart(3)}, Lücken >50 ms: ${String(gaps.filter((g) => g > 50).length).padStart(2)}, >100 ms: ${String(gaps.filter((g) => g > 100).length).padStart(2)}, längste ${Math.round(Math.max(0, ...gaps))} ms | neu gerastert ${String(raster).padStart(4)}× (${rl.size} Ebenen) | Grafik-Thread ${(gpu / 10000 / secs).toFixed(0)} %`);
