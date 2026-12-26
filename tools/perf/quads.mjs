// Zählt, was der Compositor in der Truhen-Party wirklich zeichnet: Quads und Fläche je Bild (viz.quads aus dem Trace).
// Anders als die Ebenen-Fläche aus churn.mjs zeigt das, ob Verdecktes wegfällt (deckender Grund → Brett dahinter wird
// nicht mehr gezeichnet). Gedrehte Ebenen zählen mit ihrer ganzen Fläche, nicht nur dem sichtbaren Teil.
// node quads.mjs <port> <tag>
import { chromium } from '/Users/wust/Documents/dev/vibecode/games-factory/node_modules/playwright-core/index.mjs';
const [port, tag] = process.argv.slice(2);
const W = 393, H = 873, DPR = 2.75;
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
await page.addInitScript(() => {
  localStorage.setItem('thermikdoku:settings', JSON.stringify({ lang: 'de', autoX: true }));
  localStorage.setItem('thermikdoku:save', JSON.stringify({ seenHelp: true, xp: 300, stats: { leicht: { solved: 3, best: 40, perfect: 1 } }, tut: { started: true, done: true, won: false, sent: [] } }));
});
await page.goto(`http://127.0.0.1:${port}/?splash=0&frame=0&zeit=nacht#debug`);
await page.waitForTimeout(2500);
await page.evaluate(() => document.querySelector('[data-diff="leicht"]').click());
await page.waitForTimeout(3000);
const { n, sol } = await page.evaluate(() => ({ n: window.thermikDebug.G.n, sol: Array.from(window.thermikDebug.G.solution) }));
const cells = await page.$$('#board .cell');
const dbl = async (i) => { const b = await cells[i].boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.click(x, y); await page.waitForTimeout(60); await page.mouse.click(x, y); };
for (let r = 0; r < n; r++) { await dbl(r * n + sol[r]); await page.waitForTimeout(500); }
async function probe(name) {
  await browser.startTracing(page, { categories: ['disabled-by-default-viz.quads', 'viz', 'cc'] });
  await page.waitForTimeout(400);
  const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents;
  const frames = [];
  for (const e of ev) {
    const txt = JSON.stringify(e.args || {});
    if (!txt.includes('quad_list')) continue;
    let quads = 0, area = 0;
    const walk = (o) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o.quad_list)) for (const q of o.quad_list) { quads++; const r = q.visible_rect || q.rect; if (Array.isArray(r)) area += r[2] * r[3]; } for (const v of Object.values(o)) walk(v); };
    walk(e.args);
    frames.push([quads, area]);
  }
  frames.sort((a, b) => b[0] - a[0]);
  const names = {}; for (const e of ev) if (/quad|Frame/i.test(e.name)) names[e.name] = (names[e.name] || 0) + 1;
  console.log(tag, name, frames.length ? `Bilder mit Quad-Liste: ${frames.length}, größtes: ${frames[0][0]} Quads, Fläche ${(frames[0][1] / (W * H)).toFixed(1)} Bildschirme` : 'keine Quad-Listen im Trace ' + JSON.stringify(Object.entries(names).slice(0, 8)));
}
await page.waitForFunction(() => document.querySelector('#party')?.dataset.phase === 'open', null, { timeout: 15000 });
await page.waitForTimeout(1500); await probe('Truhe offen');
await page.waitForFunction(() => document.querySelector('#party')?.dataset.phase === 'win', null, { timeout: 15000 });
await page.waitForTimeout(1500); await probe('Enthüllung 1,5 s');
await page.waitForTimeout(4500); await probe('Enthüllung 6,5 s');
await browser.close();
