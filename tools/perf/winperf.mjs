// Misst die Sieg-Animation: Bildabstände und lange Aufgaben ab dem letzten Schirm (CPU ÷4).
import { chromium } from '/Users/wust/Documents/dev/vibecode/games-factory/node_modules/playwright-core/index.mjs';
const [port = '8765', diff = 'leicht', rate = '4'] = process.argv.slice(2);
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.addInitScript(() => {
  localStorage.setItem('thermikdoku:settings', JSON.stringify({ lang: 'de' }));
  localStorage.setItem('thermikdoku:save', JSON.stringify({ seenHelp: true, xp: 100000 }));
});
const cdp = await page.context().newCDPSession(page);
await page.goto(`http://localhost:${port}/?splash=0&frame=0&zeit=tag#debug`);
await page.waitForTimeout(2500);
await page.evaluate((d) => document.querySelector(`[data-diff="${d}"]`).click(), diff);
await page.waitForTimeout(3000);
const { n, sol } = await page.evaluate(() => ({ n: window.thermikDebug.G.n, sol: Array.from(window.thermikDebug.G.solution) }));
const cells = await page.$$('#board .cell');
const dbl = async (i) => { const b = await cells[i].boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.click(x, y); await page.waitForTimeout(60); await page.mouse.click(x, y); };
for (let r = 0; r < n - 1; r++) { await dbl(r * n + sol[r]); await page.waitForTimeout(350); }
await page.waitForTimeout(1500);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: +rate });
await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'toplevel', 'blink.animations', 'cc', 'viz', 'benchmark'] });
await page.evaluate(() => {
  window.__gaps = []; let last = performance.now(); window.__t0 = last; window.__run = true;
  const loop = (t) => { window.__gaps.push([t - window.__t0, t - last]); last = t; if (window.__run) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
await dbl((n - 1) * n + sol[n - 1]);
await page.waitForTimeout(6000);
const gaps = await page.evaluate(() => { window.__run = false; return window.__gaps.slice(1); });
const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents;
const bad = gaps.filter(([, g]) => g > 25);
console.log(`Bilder: ${gaps.length}, über 25 ms: ${bad.length}, längstes: ${Math.max(...gaps.map(([, g]) => g)).toFixed(0)} ms`);
console.log('Hänger (Zeitpunkt ab Messbeginn → Dauer):', bad.map(([t, g]) => `${(t / 1000).toFixed(2)}s→${g.toFixed(0)}`).join('  '));
const main = ev.find((e) => e.name === 'thread_name' && e.args.name === 'CrRendererMain');
const mev = ev.filter((e) => e.tid === main.tid && e.pid === main.pid && e.ph === 'X');
const t0 = Math.min(...mev.map((e) => e.ts));
const KIDS = ['FunctionCall', 'TimerFire', 'EventDispatch', 'FireAnimationFrame', 'UpdateLayoutTree', 'Layout', 'PrePaint', 'Paint', 'Layerize', 'Commit', 'ParseHTML', 'MajorGC', 'MinorGC', 'Decode Image', 'HitTest'];
for (const t of mev.filter((e) => e.name === 'RunTask' && e.dur > 25000)) {
  const k = {};
  for (const e of mev) if (e !== t && e.ts >= t.ts && e.ts + e.dur <= t.ts + t.dur && KIDS.includes(e.name)) k[e.name] = (k[e.name] || 0) + e.dur;
  const fn = mev.find((e) => e.ts >= t.ts && e.ts < t.ts + t.dur && e.name === 'FunctionCall')?.args?.data;
  console.log(`  Aufgabe ${(t.dur / 1000).toFixed(0)} ms bei ${((t.ts - t0) / 1e6).toFixed(2)}s ${fn ? `[${fn.functionName || '?'}:${fn.lineNumber}]` : ''}: ` +
    Object.entries(k).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([a, b]) => `${a} ${(b / 1000).toFixed(0)}`).join(', '));
}
// Animationen, die während des Siegs nicht auf die Grafikkarte durften
const byId = {};
for (const e of ev.filter((e) => e.name === 'Animation')) (byId[e.id2?.local || e.id] ||= []).push(e.args?.data || {});
const failed = {};
for (const l of Object.values(byId)) {
  const b = l.find((x) => x.displayName); const f = l.find((x) => x.compositeFailed);
  if (b && f) { const k = `${b.displayName} @ ${b.nodeName.split(' ')[0]} (${f.compositeFailed}${f.unsupportedProperties ? ' ' + f.unsupportedProperties : ''})`; failed[k] = (failed[k] || 0) + 1; }
}
console.log('Nicht auf der GPU:', Object.entries(failed).map(([k, v]) => `${v}× ${k}`).join(' | ') || 'keine');
// Rasterzeit (läuft auf eigenen Threads, die CPU-Drosselung bremst sie nicht; auf dem Mac nur grober Hinweis)
const rt = ev.filter((e) => e.name === 'RasterTask' && e.ph === 'X');
const rb = {}; let rsum = 0;
for (const e of rt) { const k = ((e.ts - t0) / 1e6).toFixed(1); rb[k] = (rb[k] || 0) + e.dur / 1000; rsum += e.dur / 1000; }
console.log(`Raster-Aufgaben ${rt.length}, Rasterzeit ${rsum.toFixed(0)} ms; Spitzen je 0,1 s (ms):`, Object.entries(rb).filter(([, v]) => v > 5).map(([k, v]) => `${k}:${v.toFixed(0)}`).join(' ') || 'keine');
await browser.close();
