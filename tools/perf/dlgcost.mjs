// Was kostet das Umschalten einer Klasse an <html> (Dialog offen, Ruhezustand) bei CPU ÷8?
// Pausen-Regeln mit „*“ lassen den Stil aller Elemente neu rechnen. Aufruf: node dlgcost.mjs [port]
import { chromium } from '/Users/wust/Documents/dev/vibecode/games-factory/node_modules/playwright-core/index.mjs';
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const cdp = await page.context().newCDPSession(page);
const port = process.argv[2] || '8765';
await page.goto(`http://localhost:${port}/?splash=0&frame=0&zeit=nacht#debug`);
await page.waitForTimeout(2500);
await page.evaluate(() => { window.thermikDebug.store.seenHelp = true; document.querySelector('[data-diff="leicht"]').click(); });
await page.waitForTimeout(2500);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 8 });
const r = await page.evaluate(() => {
  const h = document.documentElement, out = {};
  const time = (k, f) => { document.body.offsetWidth; const t = performance.now(); f(); document.body.offsetWidth; out[k] = +(performance.now() - t).toFixed(1); };
  time('dlg-open an', () => h.classList.add('dlg-open'));
  time('dlg-open aus', () => h.classList.remove('dlg-open'));
  time('nur Modal zeigen', () => document.querySelector('#modal-win').classList.add('show'));
  document.querySelector('#modal-win').classList.remove('show');
  time('resting an', () => h.classList.add('resting'));
  time('resting aus', () => h.classList.remove('resting'));
  out.elemente = document.querySelectorAll('*').length;
  return out;
});
console.log(JSON.stringify(r));
await browser.close();
