// Prüft den Ruhezustand im Rätsel: gezeichnete Bilder (Compositor) und Hauptthread vor/nach 20 s ohne Eingabe.
import { chromium } from '/Users/wust/Documents/dev/vibecode/games-factory/node_modules/playwright-core/index.mjs';
const [port = '8765', zeit = 'tag'] = process.argv.slice(2);
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errors = [];
page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
const cdp = await page.context().newCDPSession(page);
await cdp.send('Performance.enable');
await page.goto(`http://localhost:${port}/?splash=0&frame=0&zeit=${zeit}#debug`);
await page.waitForTimeout(2500);
await page.evaluate(() => { window.thermikDebug.store.seenHelp = true; document.querySelector('[data-diff="leicht"]').click(); });
await page.waitForTimeout(2500);
// einen Schirm setzen, damit einer wippt
const box = await (await page.$$('#board .cell'))[0].boundingBox();
await page.mouse.click(box.x + 10, box.y + 10); await page.waitForTimeout(60); await page.mouse.click(box.x + 10, box.y + 10);
await page.waitForTimeout(1500);

async function phase(name) {
  const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((x) => [x.name, x.value]));
  await browser.startTracing(page, { categories: ['viz', 'cc', 'devtools.timeline'] });
  const a = await m();
  const timer0 = await page.textContent('#timer');
  await page.waitForTimeout(3000);
  const b = await m();
  const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents;
  const draws = ev.filter((e) => e.name === 'Graphics.Pipeline.DrawAndSwap' && e.ph === 'b' || e.name === 'DrawFrame' || e.name === 'Display::DrawAndSwap').length;
  const timers = ev.filter((e) => e.name === 'TimerFire').length;
  console.log(name.padEnd(12), JSON.stringify({
    resting: await page.evaluate(() => document.documentElement.classList.contains('resting')),
    gezeichneteBilder3s: draws, timerAufrufe3s: timers,
    stil: b.RecalcStyleCount - a.RecalcStyleCount, hauptthreadS: +(b.TaskDuration - a.TaskDuration).toFixed(3),
    uhr: `${timer0} → ${await page.textContent('#timer')}`,
  }));
}
await phase('aktiv');
await page.waitForTimeout(19000);
await phase('ruhend');
await page.mouse.click(box.x + 10, box.y + 10); // weckt (entfernt den Schirm wieder, egal)
await page.waitForTimeout(500);
await phase('geweckt');
console.log('Fehler:', errors);
await browser.close();
