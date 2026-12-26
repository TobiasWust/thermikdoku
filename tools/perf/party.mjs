// Misst einen Sieg samt Truhen-Party (neuer Pilot): Bildabstände, Hauptthread, Ebenen je Phase und die Audio-Last
// (erzeugte Bausteine je Sekunde, gleichzeitig klingende Quellen, Pegel am Ausgang). Schreibt den Ton als ton-<tag>.wav
// in den Temp-Ordner (zum Anhören oder für ein Spektrogramm).
// node party.mjs [port] [gelöste Rätsel: 3 = der nächste Sieg bringt einen Piloten] [cpu] [tag]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium } from '/Users/wust/Documents/dev/vibecode/games-factory/node_modules/playwright-core/index.mjs';
const [port = '8772', solved = '3', rate = '6', tag = 'x', diff = 'leicht'] = process.argv.slice(2);
const W = 393, H = 873, DPR = 2.75;
const browser = await chromium.launch({ headless: true, channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.addInitScript((solved) => {
  localStorage.setItem('thermikdoku:settings', JSON.stringify({ lang: 'de', autoX: true }));
  localStorage.setItem('thermikdoku:save', JSON.stringify({ seenHelp: true, xp: 300, stats: { leicht: { solved, best: 40, perfect: 1 } }, tut: { started: true, done: true, won: false, sent: [] } }));
  // Audio mitzählen und den Ausgang abgreifen
  const A = window.__audio = { made: [], peak: 0, clipped: 0, blocks: [], starts: [] };
  const AC = window.AudioContext;
  for (const m of ['createOscillator', 'createBufferSource', 'createGain', 'createBiquadFilter', 'createWaveShaper', 'createStereoPanner', 'createDelay', 'createConvolver', 'createDynamicsCompressor']) {
    const o = AC.prototype[m];
    AC.prototype[m] = function (...a) { A.made.push([performance.now(), m.slice(6)]); return o.apply(this, a); };
  }
  const st = AudioScheduledSourceNode.prototype.start;
  AudioScheduledSourceNode.prototype.start = function (when = 0, ...r) { A.starts.push([performance.now(), when, this.context.currentTime]); this.__st = Math.max(when, this.context.currentTime); return st.call(this, when, ...r); };
  const sp0 = AudioScheduledSourceNode.prototype.stop; A.spans = [];
  AudioScheduledSourceNode.prototype.stop = function (when = 0, ...r) { if (!this.__sp) { this.__sp = 1; A.spans.push([this.__st ?? this.context.currentTime, when || this.context.currentTime, performance.now()]); } return sp0.call(this, when, ...r); };
  const conn = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (dest, ...r) {
    if (dest === this.context.destination && !this.context.__tap && this.context instanceof AC) {
      const ctx = this.context; ctx.__tap = true; A.rate = ctx.sampleRate;
      const sp = ctx.createScriptProcessor(4096, 1, 1);
      sp.onaudioprocess = (e) => {
        if (!A.rec) return;
        const d = e.inputBuffer.getChannelData(0); let p = 0;
        for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > p) p = v; if (v >= 0.999) A.clipped++; }
        if (p > A.peak) A.peak = p;
        A.blocks.push(Array.from(d, (v) => Math.round(v * 32767)));
      };
      conn.call(this, sp); conn.call(sp, ctx.destination);
    }
    return conn.call(this, dest, ...r);
  };
}, +solved);
const cdp = await page.context().newCDPSession(page);
await page.goto(`http://127.0.0.1:${port}/?splash=0&frame=0&zeit=nacht#debug`);
await page.waitForTimeout(2500);
await page.evaluate((d) => document.querySelector(`[data-diff="${d}"]`).click(), diff);
await page.waitForTimeout(3000);
const { n, sol } = await page.evaluate(() => ({ n: window.thermikDebug.G.n, sol: Array.from(window.thermikDebug.G.solution) }));
const cells = await page.$$('#board .cell');
const dbl = async (i) => { const b = await cells[i].boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.click(x, y); await page.waitForTimeout(60); await page.mouse.click(x, y); };
for (let r = 0; r < n - 1; r++) { await dbl(r * n + sol[r]); await page.waitForTimeout(500); }
await page.waitForTimeout(1500);
let layers = [];
cdp.on('LayerTree.layerTreeDidChange', (e) => { if (e.layers) layers = e.layers; });
await cdp.send('LayerTree.enable');
await page.waitForTimeout(500);
const vis = (l) => { const x0 = Math.max(0, l.offsetX), y0 = Math.max(0, l.offsetY), x1 = Math.min(W, l.offsetX + l.width), y1 = Math.min(H, l.offsetY + l.height); return Math.max(0, x1 - x0) * Math.max(0, y1 - y0); };
const drawn = () => layers.filter((l) => l.drawsContent && !l.invisible);
const area = () => +(drawn().reduce((a, l) => a + vis(l), 0) / (W * H)).toFixed(1);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: +rate });
await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'toplevel', 'blink.animations'] });
await page.evaluate(() => {
  const A = window.__audio; A.rec = true; A.made.length = 0; A.starts.length = 0; A.recFrom = performance.now();
  window.__gaps = []; let last = performance.now(); window.__t0 = last; window.__run = true;
  const loop = (t) => { window.__gaps.push([t - window.__t0, t - last]); last = t; if (window.__run) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
await dbl((n - 1) * n + sol[n - 1]);
const samples = [];
for (let i = 0; i < 26; i++) {
  await page.waitForTimeout(500);
  samples.push([((i + 1) * 0.5).toFixed(1), drawn().length, area(), await page.evaluate(() => document.querySelector('#party')?.dataset.phase || (document.querySelector('#modal-win.show') ? 'fenster' : '-'))]);
}
const res = await page.evaluate(() => { window.__run = false; const A = window.__audio; A.rec = false; return { gaps: window.__gaps.slice(1), t0: window.__t0, made: A.made, starts: A.starts, peak: A.peak, clipped: A.clipped, blocks: A.blocks, rate: A.rate, spans: A.spans.filter((x) => x[2] >= A.recFrom) }; });
const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents;
await browser.close();
{ let t0 = Infinity; for (const e of ev) if (e.ts && e.ts < t0) t0 = e.ts; const rows = {};
  for (const e of ev) { if (!e.dur || e.ph !== 'X' || ['RunTask', 'ThreadControllerImpl::RunTask', 'ThreadPool_RunTask', 'SimpleWatcher::OnHandleReady', 'Receive mojo message'].includes(e.name) || /RunTask|mojo|Closure|TaskGraph/.test(e.name)) continue; const s = Math.floor((e.ts - t0) / 1e6); if (s < +(process.env.VON || 7) || s > +(process.env.BIS || 9)) continue; rows[e.name] = (rows[e.name] || 0) + e.dur / 1000; }
  console.log('Sekunde 7–10, ms je Art:', Object.entries(rows).sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ')); }
{ const byId = {}; for (const e of ev.filter((e) => e.name === 'Animation')) (byId[e.id2?.local || e.id] ||= []).push(e.args?.data || {});
  const failed = {}; for (const l of Object.values(byId)) { const b = l.find((x) => x.displayName); const f = l.find((x) => x.compositeFailed);
    if (b && f) { const k = `${b.displayName} @ ${b.nodeName} (${f.compositeFailed}${f.unsupportedProperties ? ' ' + f.unsupportedProperties : ''})`; failed[k] = (failed[k] || 0) + 1; } }
  console.log('Nicht auf der GPU:', Object.entries(failed).map(([k, v]) => `${v}× ${k}`).join(' | ') || 'keine'); }
const long = res.gaps.filter(([, d]) => d > 25);
console.log(`== ${tag} (${n}×${n}, CPU ÷${rate})`);
console.log(`Bilder ${res.gaps.length}, über 25 ms: ${long.length}, über 50 ms: ${res.gaps.filter(([, d]) => d > 50).length}, längstes ${Math.round(Math.max(...res.gaps.map((g) => g[1])))} ms`);
const perSec = {}; for (const [t, d] of long) { const s = Math.floor(t / 1000); perSec[s] = (perSec[s] || 0) + 1; }
console.log('Hänger je Sekunde:', JSON.stringify(perSec));
const tasks = ev.filter((e) => e.name === 'RunTask' && e.dur > 50000).length;
const sum = (name) => Math.round(ev.filter((e) => e.name === name && e.dur).reduce((a, e) => a + e.dur, 0) / 1000);
console.log(`Aufgaben > 50 ms: ${tasks}; Summe ms: Stil ${sum('UpdateLayoutTree')}, Layout ${sum('Layout')}, Paint ${sum('Paint')}, Layerize ${sum('Layerize')}, Skript ${sum('FunctionCall') + sum('EvaluateScript')}, Timer ${sum('TimerFire')}`);
console.log('Ebenen/Fläche je 0,5 s:', samples.map((s) => `${s[0]}s ${s[3]} ${s[1]}/${s[2]}`).join(' | '));
// Audio
const kinds = {}; for (const [, k] of res.made) kinds[k] = (kinds[k] || 0) + 1;
const bySec = {}; for (const [t] of res.made) { const s = Math.floor((t - res.t0) / 1000); bySec[s] = (bySec[s] || 0) + 1; }
const late = res.starts.filter(([, when, now]) => when && when < now + 0.005).length;
console.log(`Audio: ${res.made.length} Knoten erzeugt ${JSON.stringify(kinds)}`);
console.log('Knoten je Sekunde:', JSON.stringify(bySec), `| Quellen gestartet: ${res.starts.length}, davon zu spät geplant: ${late}`);
console.log(`Ausgang: Spitze ${res.peak.toFixed(3)}, Samples an der Grenze: ${res.clipped}`);
{ const pts = []; for (const [a, b] of res.spans) { pts.push([a, 1], [b, -1]); } pts.sort((x, y) => x[0] - y[0] || x[1] - y[1]); let c = 0, m = 0; for (const [, d] of pts) { c += d; if (c > m) m = c; }
  console.log(`Gleichzeitig klingende Quellen (Effekte und Musik), Spitze: ${m}`);
  const a0 = Math.min(...res.spans.map((x) => x[0])); const line = [];
  for (let t = 0; t < 14; t += 0.5) line.push(`${t}:${res.spans.filter(([a, b]) => a <= a0 + t && b > a0 + t).length}`);
  console.log('Quellen je 0,5 s (Audio-Zeit ab erstem Klang):', line.join(' ')); }
const pcm = Int16Array.from(res.blocks.flat());
const hdr = Buffer.alloc(44); hdr.write('RIFF', 0); hdr.writeUInt32LE(36 + pcm.byteLength, 4); hdr.write('WAVEfmt ', 8); hdr.writeUInt32LE(16, 16); hdr.writeUInt16LE(1, 20); hdr.writeUInt16LE(1, 22);
hdr.writeUInt32LE(res.rate, 24); hdr.writeUInt32LE(res.rate * 2, 28); hdr.writeUInt16LE(2, 32); hdr.writeUInt16LE(16, 34); hdr.write('data', 36); hdr.writeUInt32LE(pcm.byteLength, 40);
const wav = path.join(os.tmpdir(), `ton-${tag}.wav`);
fs.writeFileSync(wav, Buffer.concat([hdr, Buffer.from(pcm.buffer)]));
console.log('Ton:', wav);
if (errors.length) console.log('Fehler:', errors.slice(0, 3));
