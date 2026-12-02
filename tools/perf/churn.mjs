// Grafiklast wie auf einem Android-Handy (393×873 @2,75):
//  - Fläche pro Bild: Summe der sichtbaren Ebenen (in Bildschirmen) im Ruhezustand im Rätsel
//  - neue Ebenen (Anzahl und Fläche), die beim Tippen, beim Tipp-Knopf und beim Sieg erst gerastert werden müssen
import { chromium } from '/Users/wust/Documents/dev/vibecode/games-factory/node_modules/playwright-core/index.mjs';
const [url, tag = '?', zeit = 'nacht'] = process.argv.slice(2);
const W = 393, H = 873, DPR = 2.75;
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
await page.addInitScript(() => {
  localStorage.setItem('thermikdoku:settings', JSON.stringify({ lang: 'de', autoX: true }));
  localStorage.setItem('thermikdoku:save', JSON.stringify({ seenHelp: true, xp: 300 }));
  localStorage.setItem('thermikdoku.v2', 'null');
});
await page.goto(`${url}?splash=0&frame=0&zeit=${zeit}#debug`);
await page.waitForTimeout(2500);
await page.evaluate(() => (document.querySelector('[data-diff="mittel"]') || document.querySelector('[data-diff="leicht"]')).click());
await page.waitForTimeout(3000);
const { n, sol } = await page.evaluate(() => ({ n: window.thermikDebug.G.n, sol: Array.from(window.thermikDebug.G.solution) }));
const cells = await page.$$('#board .cell');
const at = async (i) => { const b = await cells[i].boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
const tap = async (i) => { const [x, y] = await at(i); await page.mouse.click(x, y); };
const dbl = async (i) => { const [x, y] = await at(i); await page.mouse.click(x, y); await page.waitForTimeout(60); await page.mouse.click(x, y); };
const cdp = await page.context().newCDPSession(page);
let layers = [];
cdp.on('LayerTree.layerTreeDidChange', (e) => { if (e.layers) layers = e.layers; });
await cdp.send('LayerTree.enable');
await page.waitForTimeout(800);
const vis = (l) => { const x0 = Math.max(0, l.offsetX), y0 = Math.max(0, l.offsetY), x1 = Math.min(W, l.offsetX + l.width), y1 = Math.min(H, l.offsetY + l.height); return Math.max(0, x1 - x0) * Math.max(0, y1 - y0); };
const drawn = () => layers.filter((l) => l.drawsContent && !l.invisible);
const screens = () => (drawn().reduce((a, l) => a + vis(l), 0) / (W * H)).toFixed(1);
const out = [`Ruhe: ${drawn().length} Ebenen, Fläche pro Bild ${screens()} Bildschirme`];
async function churn(name, fn, waits) {
  const before = new Set(drawn().map((l) => l.layerId));
  await fn();
  let maxNew = 0, maxArea = 0, maxScr = 0;
  for (const w of waits) {
    await page.waitForTimeout(w);
    const nw = drawn().filter((l) => !before.has(l.layerId));
    const area = nw.reduce((a, l) => a + l.width * l.height, 0) / (W * H);
    if (nw.length > maxNew) maxNew = nw.length;
    if (area > maxArea) maxArea = area;
    maxScr = Math.max(maxScr, +screens());
  }
  out.push(`${name}: bis ${maxNew} neue Ebenen (${maxArea.toFixed(2)} Bildschirme neu zu rastern), Fläche pro Bild bis ${maxScr.toFixed(1)}`);
}
const wrong = [...Array(n * n).keys()].filter((i) => sol[(i / n) | 0] !== i % n);
await churn('× setzen', () => tap(wrong[3]), [60, 120, 250]);
await page.waitForTimeout(800);
await churn('Schirm setzen', () => dbl(sol[0]), [60, 150, 300, 600]);
await page.waitForTimeout(1200);
await churn('Tipp-Knopf', () => page.evaluate(() => document.querySelector('[data-action="hint"]').click()), [60, 150, 300, 600]);
await page.waitForTimeout(1500);
await page.evaluate(() => document.querySelector('#toast')?.click());
for (let r = 1; r < n - 1; r++) { await dbl(r * n + sol[r]); await page.waitForTimeout(450); }
await page.waitForTimeout(1500);
await churn('Sieg', () => dbl((n - 1) * n + sol[n - 1]), [60, 150, 300, 600, 1000, 1500, 2200]);
console.log(`${tag} (${zeit}, ${n}×${n}):\n  ` + out.join('\n  '));
await browser.close();
