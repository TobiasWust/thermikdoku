// Listet die großen Grafik-Ebenen (≥ 30 % Bildschirm) im laufenden Rätsel mit Element und Grund
// (compositingReasons), z.B. BackdropFilter, Overlap. Aufruf: node biglayers.mjs [port] [tag] [stufe]
import { chromium } from '/Users/wust/Documents/dev/vibecode/games-factory/node_modules/playwright-core/index.mjs';
const [port = '8765', tag = 'neu', diff = 'leicht'] = process.argv.slice(2);
const DPR = 2.75; // typisches Android-Handy
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: DPR, isMobile: true, hasTouch: true });
await page.addInitScript(() => {
  localStorage.setItem('thermikdoku:settings', JSON.stringify({ lang: 'de' }));
  localStorage.setItem('thermikdoku:save', JSON.stringify({ seenHelp: true, xp: 100000 }));
});
await page.goto(`http://localhost:${port}/?splash=0&frame=0&zeit=tag#debug`);
await page.waitForTimeout(2500);
await page.evaluate((d) => document.querySelector(`[data-diff="${d}"]`).click(), diff);
await page.waitForTimeout(3000);
const { n, sol } = await page.evaluate(() => ({ n: window.thermikDebug.G.n, sol: Array.from(window.thermikDebug.G.solution) }));
const cells = await page.$$('#board .cell');
const dbl = async (i) => { const b = await cells[i].boundingBox(); const x = b.x + b.width / 2, y = b.y + b.height / 2; await page.mouse.click(x, y); await page.waitForTimeout(60); await page.mouse.click(x, y); };
for (let r = 0; r < n - 1; r++) { await dbl(r * n + sol[r]); await page.waitForTimeout(350); }
await page.waitForTimeout(1500);
const cdp = await page.context().newCDPSession(page);
let latest = [];
cdp.on('LayerTree.layerTreeDidChange', (e) => { if (e.layers) latest = e.layers; });
await cdp.send('DOM.enable'); await cdp.send('DOM.getDocument', { depth: -1 }); await cdp.send('LayerTree.enable');
await page.waitForTimeout(300);
const stat = (label) => {
  const draw = latest.filter((l) => l.drawsContent && !l.invisible);
  const mb = draw.reduce((a, l) => a + l.width * l.height * DPR * DPR * 4, 0) / 1e6;
  const big = draw.filter((l) => l.width * l.height > 390 * 844 * 0.5).length;
  return `${label}: ${draw.length} Ebenen, ~${mb.toFixed(0)} MB, davon bildschirmgroß ${big}`;
};
const big = latest.filter((l) => l.drawsContent && !l.invisible && l.width * l.height > 390 * 844 * 0.3);
for (const l of big) {
  let d = '?';
  try { if (l.backendNodeId) { const r = await cdp.send('DOM.describeNode', { backendNodeId: l.backendNodeId }); const nd = r.node; d = `${nd.localName || nd.nodeName}${nd.attributes ? ' ' + nd.attributes.join(' ').slice(0, 80) : ''}`; } } catch (e) { d = 'err ' + e.message; }
  let why = '';
  try { const r = await cdp.send('LayerTree.compositingReasons', { layerId: l.layerId }); why = (r.compositingReasonIds || r.compositingReasons || []).join(','); } catch {}
  console.log(`  ${Math.round(l.width)}×${Math.round(l.height)} ${d} :: ${why}`);
}
await browser.close(); process.exit(0);
const out = [stat('vorher')];
const t0 = Date.now();
await dbl((n - 1) * n + sol[n - 1]);
for (const at of [100, 250, 500, 800, 1100, 1500, 2000, 2600]) {
  await page.waitForTimeout(Math.max(0, at - (Date.now() - t0)));
  out.push(stat(`+${at}ms`));
}
console.log(`${tag} (${diff}, DPR ${DPR}):\n  ` + out.join('\n  '));
await browser.close();
