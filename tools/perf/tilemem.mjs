// Echter Kachel-Speicher (cc/tile_memory aus Chromes Memory-Dump) im Rätsel, wie auf einem Android-Handy.
import { chromium } from '/Users/wust/Documents/dev/vibecode/games-factory/node_modules/playwright-core/index.mjs';
const [url, tag = '?', zeit = 'nacht'] = process.argv.slice(2);
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 393, height: 873 }, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true });
await page.addInitScript(() => {
  localStorage.setItem('thermikdoku:settings', JSON.stringify({ lang: 'de', autoX: true }));
  localStorage.setItem('thermikdoku:save', JSON.stringify({ seenHelp: true, xp: 300 }));
  localStorage.setItem('thermikdoku.v2', 'null');
});
await page.goto(`${url}?splash=0&frame=0&zeit=${zeit}#debug`);
await page.waitForTimeout(2500);
await page.evaluate(() => (document.querySelector('[data-diff="mittel"]') || document.querySelector('[data-diff="leicht"]')).click());
await page.waitForTimeout(3500);
const browserCdp = await browser.newBrowserCDPSession();
const chunks = [];
browserCdp.on('Tracing.dataCollected', (e) => chunks.push(...e.value));
const done = new Promise((r) => browserCdp.on('Tracing.tracingComplete', r));
await browserCdp.send('Tracing.start', { traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], memoryDumpConfig: { triggers: [] } }, transferMode: 'ReportEvents' });
await page.waitForTimeout(500);
await browserCdp.send('Tracing.requestMemoryDump', { deterministic: true, levelOfDetail: 'detailed' });
await browserCdp.send('Tracing.end');
await done;
const sums = {};
for (const e of chunks) {
  const alloc = e.args?.dumps?.allocators;
  if (!alloc) continue;
  for (const [name, a] of Object.entries(alloc)) {
    const m = name.match(/^(cc\/tile_memory|gpu\/shared_images|gpu\/gl|cc\/resource_memory|viz\/resource)/);
    if (!m || name.split('/').length > 3) continue;
    const sz = a.attrs?.size?.value ? parseInt(a.attrs.size.value, 16) : 0;
    sums[m[1]] = (sums[m[1]] || 0) + sz;
  }
}
console.log(tag.padEnd(9), zeit.padEnd(6), Object.entries(sums).map(([k, v]) => `${k}=${(v / 1e6).toFixed(1)}MB`).join('  ') || 'keine Daten');
await browser.close();
