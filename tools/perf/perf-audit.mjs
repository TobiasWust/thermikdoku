// Leistungs-Prüfung für ein Spiel aus der Games Factory (aus der Thermikdoku-Ruckel-Analyse).
// Aufruf: node perf-audit.mjs <url> [vorher.js]
//   url       z.B. http://localhost:8801/?splash=0&frame=0
//   vorher.js optional: Datei mit JS, das im Spiel ausgeführt wird, bevor gemessen wird
//             (z.B. Spielen-Knopf klicken, um den Spielbildschirm zu messen). Darf ein Promise liefern.
// Misst je 4 s Ruhezustand auf 4-fach gedrosselter CPU (Handy-ähnlich):
//   - Layouts / Stil-Neuberechnungen / Hauptthread-Zeit (Ziel: Layouts ≈ 0 im Ruhezustand)
//   - Bildabstände (Ziel: keine Bilder > 25 ms)
//   - Animationen, die Chrome NICHT an die Grafikkarte gibt (compositeFailed), mit Grund
import { chromium } from '/Users/wust/Documents/dev/vibecode/games-factory/node_modules/playwright-core/index.mjs';
import { readFileSync } from 'node:fs';

const url = process.argv[2];
const pre = process.argv[3] ? readFileSync(process.argv[3], 'utf8') : null;
if (!url) { console.error('Aufruf: node perf-audit.mjs <url> [vorher.js]'); process.exit(1); }

// Chromes Gründe (Bitmaske aus compositor_animations.h)
const REASONS = {
  [1 << 3]: 'Timing nicht unterstützt', [1 << 5]: 'Ziel ohne gültige Ebene', [1 << 6]: 'mehrere Animationen auf derselben Eigenschaft',
  [1 << 9]: 'nicht-CSS-Eigenschaft (z.B. SVG-Attribut)', [1 << 10]: 'transform auf diesem Element nicht beschleunigbar (SVG-Kind, inline)',
  [1 << 12]: 'filter verschiebt Pixel', [1 << 13]: 'Eigenschaft nicht beschleunigbar (left/top/width/background-position/box-shadow …)',
  [1 << 17]: 'ohne sichtbare Wirkung (unsichtbar, außerhalb, Größe 0) → läuft trotzdem auf dem Hauptthread',
  [1 << 19]: 'keine sichtbare Änderung', [1 << 21]: 'SVG mit eigener transform-Eigenschaft',
};
const why = (m) => Object.entries(REASONS).filter(([b]) => m & b).map(([, t]) => t).join('; ') || `Code ${m}`;

const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errors = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
const cdp = await page.context().newCDPSession(page);
await cdp.send('Performance.enable');
await browser.startTracing(page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'blink.animations'] });
await page.goto(url);
await page.waitForTimeout(3500);
if (pre) { await page.evaluate(`(async () => { ${pre} })()`); await page.waitForTimeout(3000); }
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

const metrics = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
const a = await metrics();
await page.evaluate(() => {
  window.__gaps = []; let last = performance.now(); window.__run = true;
  const loop = (t) => { window.__gaps.push(t - last); last = t; if (window.__run) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
});
await page.waitForTimeout(4000);
const gaps = (await page.evaluate(() => { window.__run = false; return window.__gaps.slice(1); })).sort((x, y) => x - y);
const b = await metrics();
const d = (k) => +(b[k] - a[k]).toFixed(3);
console.log('Ruhezustand 4 s (CPU ÷4):', JSON.stringify({
  bilder: gaps.length, laengstesBildMs: +gaps.at(-1)?.toFixed(1), bilderUeber25ms: gaps.filter((g) => g > 25).length,
  layouts: d('LayoutCount'), stilBerechnungen: d('RecalcStyleCount'), hauptthreadS: d('TaskDuration'), layoutS: d('LayoutDuration'), stilS: d('RecalcStyleDuration'),
}));

const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents.filter((e) => e.name === 'Animation');
const byId = {};
for (const e of ev) (byId[e.id2?.local || e.id] ||= []).push(e.args?.data || {});
const failed = {};
for (const list of Object.values(byId)) {
  const bgn = list.find((x) => x.displayName); const f = list.find((x) => x.compositeFailed);
  if (!f) continue;
  const k = `${bgn?.displayName || '?'} @ ${bgn?.nodeName || '?'} → ${why(f.compositeFailed)}${f.unsupportedProperties ? ` [${f.unsupportedProperties.join(', ')}]` : ''}`;
  failed[k] = (failed[k] || 0) + 1;
}
console.log('Fehlversuche, an die Grafikkarte zu geben (nur Hinweise: Chrome versucht es beim Laden teils, bevor Bilder da sind,\n'
  + 'und schafft es später; Maßstab sind die Zahlen oben. Verdächtig ist eine Endlos-Animation, wenn layouts/hauptthreadS hoch bleiben):');
console.log(Object.entries(failed).sort().map(([k, v]) => `  ${v}× ${k}`).join('\n') || '  keine');

// Laufende Endlos-Animationen und was sie animieren
const running = await page.evaluate(() => {
  const out = {};
  for (const an of document.getAnimations()) {
    if (an.playState !== 'running' || an.effect?.getTiming().iterations !== Infinity) continue;
    const props = new Set();
    for (const k of an.effect.getKeyframes()) for (const p of Object.keys(k)) if (!['offset', 'easing', 'composite', 'computedOffset'].includes(p)) props.add(p);
    const key = `${an.animationName || '(JS)'}: ${[...props].join(',')}`;
    out[key] = (out[key] || 0) + 1;
  }
  return out;
});
console.log('Laufende Endlos-Animationen:');
console.log(Object.entries(running).map(([k, v]) => `  ${v}× ${k}`).join('\n') || '  keine');
console.log('Konsole:', errors.length ? errors : 'sauber');
await browser.close();
