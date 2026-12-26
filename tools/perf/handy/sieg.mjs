// Truhen-Party im Chrome auf dem Handy messen: node handy.mjs <tag> [szenen: pilot,schmuck]
// Voraussetzung: serve.mjs läuft auf 8781, adb reverse/forward stehen, Chrome ist auf dem Handy offen.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
const [tag = 'x', scenes = 'pilot,schmuck', extra = ''] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tabs = await (await fetch(`http://127.0.0.1:${process.env.PORT || 9222}/json`)).json();
const tab = tabs.find((t) => t.type === 'page' && /localhost:8781/.test(t.url)) || tabs.find((t) => t.type === 'page');
if (!tab) throw new Error('Kein Tab');
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const wait = new Map(); let chunks = [], done = null;
ws.onmessage = (m) => { const d = JSON.parse(m.data);
  if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); }
  else if (d.method === 'LayerTree.layerTreeDidChange' && d.params.layers) layers = d.params.layers;
  else if (d.method === 'Tracing.dataCollected') chunks.push(...d.params.value);
  else if (d.method === 'Tracing.tracingComplete') done?.(); };
let layers = [];
const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, userGesture: true, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'Fehler in der Seite'); return r.result?.result?.value; };
const tap = async (x, y) => { await cdp('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); await sleep(40); await cdp('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
await cdp('Page.enable'); await cdp('Network.enable'); await cdp('Network.setBypassServiceWorker', { bypass: true });
const init = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `if (location.port === '8781') {
  localStorage.setItem('thermikdoku:settings', JSON.stringify({ lang: 'de', autoX: true }));
  localStorage.setItem('thermikdoku:save', JSON.stringify({ seenHelp: true, xp: 300, stats: { leicht: { solved: 3, best: 40, perfect: 1 } }, tut: { started: true, done: true, won: false, sent: [] } }));
  ${extra}
}` });
await cdp('Page.navigate', { url: 'http://localhost:8781/?splash=0&frame=0&zeit=nacht#debug' });
await sleep(300); await cdp('Page.reload', { ignoreCache: true }); // gleiche Adresse wäre sonst kein neues Laden
await sleep(5000);
const rect = (sel) => ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)})?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : null })()`);
{ const p = await rect('[data-diff="leicht"]'); if (!p) throw new Error('Startknopf fehlt'); await tap(...p); }
await sleep(4000);
const { n, sol } = await ev(`({ n: thermikDebug.G.n, sol: Array.from(thermikDebug.G.solution) })`);
const cell = (i) => ev(`(() => { const r = document.querySelectorAll('#board .cell')[${i}].getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] })()`);
const dbl = async (i) => { const p = await cell(i); for (let k = 0; k < 4; k++) { if (await ev(`thermikDebug.G.cells[${i}]`) === 2) return; await tap(...p); await sleep(90); await tap(...p); await sleep(450); } if (!(await ev(`thermikDebug.G.done`)) && await ev(`thermikDebug.G.cells[${i}]`) !== 2) throw new Error('Schirm ließ sich nicht setzen: Feld ' + i); };
for (let r = 0; r < n - 1; r++) { await dbl(r * n + sol[r]); await sleep(600); }
await sleep(1500);
const CATS = ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'toplevel', 'benchmark', 'cc', 'blink.animations', 'gpu', 'viz'];
async function measure(name, secs, start) {
  chunks = [];
  await cdp('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: CATS, recordMode: 'recordUntilFull' } });
  await ev(`(() => { window.__gaps = []; let last = performance.now(); window.__t0 = last; window.__run = true; window.__ph = [];
    const loop = (t) => { __gaps.push([Math.round(t - __t0), +(t - last).toFixed(1)]); last = t; const p = document.querySelector('#party')?.dataset.phase || ''; if (!__ph.length || __ph.at(-1)[1] !== p) __ph.push([Math.round(t - __t0), p]); if (__run) requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    window.__loaf = []; try { window.__po?.disconnect(); window.__po = new PerformanceObserver((l) => { for (const e of l.getEntries()) __loaf.push({ t: Math.round(e.startTime - __t0), d: Math.round(e.duration), stil: Math.round(e.styleAndLayoutStart ? e.startTime + e.duration - e.styleAndLayoutStart : 0), block: Math.round(e.blockingDuration), s: e.scripts.map((s) => [Math.round(s.duration), s.invokerType, (s.sourceFunctionName || s.invoker || '').slice(0, 40), Math.round(s.forcedStyleAndLayoutDuration)]) }); }); __po.observe({ type: 'long-animation-frame', buffered: false }); } catch (e) {}
    return 1 })()`);
  await start();
  await sleep(secs * 1000);
  const res = JSON.parse(await ev(`(() => { __run = false; return JSON.stringify({ gaps: __gaps.slice(1), ph: __ph, loaf: __loaf, fx: document.querySelectorAll('#fx > *').length }) })()`));
  await new Promise((r) => { done = r; cdp('Tracing.end'); });
  const file = `trace-${tag}-${name}.json`; fs.writeFileSync(file, JSON.stringify(chunks));
  const over = (ms) => res.gaps.filter(([, d]) => d > ms).length;
  console.log(`== ${tag} / ${name}: ${res.gaps.length} Bilder in ${secs} s (Hauptthread), über 25 ms: ${over(25)}, über 50 ms: ${over(50)}, über 100 ms: ${over(100)}, längstes ${Math.max(...res.gaps.map((g) => g[1]))} ms`);
  console.log('Phasen:', res.ph.map(([t, p]) => `${(t / 1000).toFixed(1)}s ${p || '-'}`).join(' | '));
  console.log('Hänger über 50 ms:', res.gaps.filter(([, d]) => d > 50).map(([t, d]) => `${(t / 1000).toFixed(2)}s ${Math.round(d)}`).join(', ') || 'keine');
  for (const l of res.loaf.filter((l) => l.d > 60).slice(0, 14)) console.log(`  langes Bild bei ${(l.t / 1000).toFixed(2)} s: ${l.d} ms, Stil/Layout ${l.stil} ms, Skripte: ${l.s.map((s) => `${s[0]} ms ${s[1]} ${s[2]}${s[3] ? ` (erzwungenes Layout ${s[3]})` : ''}`).join('; ') || '-'}`);
  console.log('Trace:', file, chunks.length, 'Ereignisse');
}
await cdp('DOM.enable'); await cdp('LayerTree.enable');
let seen = new Map();
const grab = async () => { for (const l of layers) if (!seen.has(String(l.layerId))) { let who = '?';
  if (l.backendNodeId) { const d = await cdp('DOM.describeNode', { backendNodeId: l.backendNodeId }); const nd = d.result?.node; if (nd) { const at = nd.attributes || []; const g = (k) => { const i = at.indexOf(k); return i >= 0 ? at[i + 1] : ''; }; who = `${nd.nodeName.toLowerCase()}${g('id') ? '#' + g('id') : ''}${g('class') ? '.' + g('class').trim().split(/\s+/).join('.') : ''}`; } }
  seen.set(String(l.layerId), `${l.width}×${l.height} ${who}`); } };
await measure('sieg', 2.6, async () => { await dbl((n - 1) * n + sol[n - 1]); for (const t of [150, 400, 500, 600]) { await sleep(t); await grab(); } });
const ev2 = JSON.parse(fs.readFileSync(`trace-${tag}-sieg.json`)); let t0 = Infinity; for (const e of ev2) if (e.ts && e.ph !== 'M' && e.ts < t0) t0 = e.ts;
const cnt = new Map(); for (const e of ev2) if (e.name === 'RasterTask' && e.ph === 'X') { const k = String(e.args?.tileData?.layerId); const o = cnt.get(k) || { n: 0, a: 1e9, b: 0 }; o.n++; o.a = Math.min(o.a, (e.ts - t0) / 1e6); o.b = Math.max(o.b, (e.ts - t0) / 1e6); cnt.set(k, o); }
for (const [k, o] of [...cnt].sort((x, y) => y[1].n - x[1].n).slice(0, 12)) console.log(`${String(o.n).padStart(4)}× ${o.a.toFixed(2)}–${o.b.toFixed(2)} s  Ebene ${k}: ${seen.get(k) || 'unbekannt'}`);
ws.close();
