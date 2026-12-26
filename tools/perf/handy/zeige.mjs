// Spielt eine Showcase-Szene eines Karakuri-Spiels in der Test-App auf dem Handy und misst dabei.
// node zeige.mjs <szene> <tag> [nachlauf-s]   (Spiel wird von serve.mjs auf 8781 ausgeliefert, Messzugang auf PORT)
import fs from 'node:fs';
const [scene, tag, tail = '3'] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tabs = await (await fetch(`http://127.0.0.1:${process.env.PORT || 9223}/json`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0, done; const wait = new Map(), chunks = []; let layers = []; const calls = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data);
  if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); }
  else if (d.method === 'LayerTree.layerTreeDidChange' && d.params.layers) layers = d.params.layers;
  else if (d.method === 'Runtime.bindingCalled' && d.params.name === '__scCall') calls.push(JSON.parse(d.params.payload));
  else if (d.method === 'Tracing.dataCollected') chunks.push(...d.params.value);
  else if (d.method === 'Tracing.tracingComplete') done?.(); };
const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, userGesture: true, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value; };
const touch = (type, x, y) => cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: Math.round(x), y: Math.round(y), id: 1, radiusX: 8, radiusY: 8, force: 1 }] });
await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('DOM.enable'); await cdp('LayerTree.enable');
await cdp('Page.navigate', { url: 'http://localhost:8781/kit/kit.json' }); await sleep(1200);
await ev(`(async () => { const m = await import('/tools/showcase.js?t=' + Date.now()); const st = (await m.storage?.(${JSON.stringify(scene)})) || {}; localStorage.clear(); for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); return Object.keys(st).join(','); })()`);
await cdp('Page.navigate', { url: 'http://localhost:8781/?splash=0#debug' }); await sleep(5000);
await cdp('Runtime.addBinding', { name: '__scCall' });
const CATS = ['devtools.timeline', 'toplevel', 'benchmark', 'cc', 'blink.animations', 'gpu', 'viz'];
await cdp('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: CATS, recordMode: 'recordUntilFull' } });
const t0 = Date.now(); const marks = [];
const snap = () => new Map(layers.map((l) => [l.layerId, l]));
const before = snap();
await ev(`(() => { let n = 0; window.__scWait = {}; window.__scEnd = null;
  const call = (type, arg) => new Promise((r) => { const k = ++n; __scWait[k] = r; __scCall(JSON.stringify({ k, type, arg })); });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)); let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sc = { mode: 'video', rand, wait,
    async until(fn, ms = 15000, step = 100) { for (let t = 0; t < ms; t += step) { try { if (await fn()) return true; } catch {} await wait(step); } return false; },
    think: (min = 450, max = 950) => wait(min + rand() * (max - min)),
    click: (selector) => call('click', { selector }), swipe: (x1, y1, x2, y2, ms = 300) => call('swipe', { x1, y1, x2, y2, ms }),
    finger: () => Promise.resolve(), shot: (label) => call('mark', { name: 'Bild: ' + label }), mark: (name) => call('mark', { name }) };
  import('/tools/showcase.js?t=' + Date.now()).then((m) => m.play(${JSON.stringify(scene)}, sc)).then((r) => { window.__scEnd = JSON.stringify(r || {}); }, (e) => { window.__scEnd = 'FEHLER ' + e; });
})()`);
let end = null;
for (let i = 0; i < 1200 && end == null; i++) {
  while (calls.length) { const q = calls.shift();
    if (q.type === 'mark') marks.push([(Date.now() - t0) / 1000, q.arg.name]);
    else if (q.type === 'click') { const p = await ev(`(() => { const e = document.querySelector(${JSON.stringify(q.arg.selector)}); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); if (p) { await touch('touchStart', ...p); await sleep(60); await touch('touchEnd'); } }
    else if (q.type === 'swipe') { const { x1, y1, x2, y2, ms } = q.arg, n = Math.max(4, Math.round(ms / 16)); await touch('touchStart', x1, y1); for (let k = 1; k <= n; k++) { await sleep(ms / n); await touch('touchMove', x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n); } await touch('touchEnd'); }
    await ev(`(window.__scWait[${q.k}]?.(null), delete window.__scWait[${q.k}], 1)`); }
  await sleep(25); if (i % 8 === 0) end = await ev('window.__scEnd');
}
const tEnd = (Date.now() - t0) / 1000;
await sleep(+tail * 1000);
const after = snap();
await new Promise((r) => { done = r; cdp('Tracing.end'); });
fs.writeFileSync(`trace-${tag}.json`, JSON.stringify(chunks));
console.log(`Szene ${scene}: Ende nach ${tEnd.toFixed(1)} s → ${String(end).slice(0, 80)}`);
console.log('Marken:', marks.map(([t, n]) => `${t.toFixed(1)}s ${n}`).join(' | '));
const rows = [];
for (const [k, l] of after) { const d = l.paintCount - (before.get(k)?.paintCount ?? 0); if (d > 15) rows.push([d, l]); }
rows.sort((x, y) => y[0] - x[0]);
console.log(`Ebenen ${after.size}; mehr als 15× neu gezeichnet: ${rows.length}`);
for (const [n, l] of rows.slice(0, 14)) { let who = '?';
  if (l.backendNodeId) { const d = await cdp('DOM.describeNode', { backendNodeId: l.backendNodeId }); const nd = d.result?.node; if (nd) { const at = nd.attributes || []; const g = (k) => { const i = at.indexOf(k); return i >= 0 ? at[i + 1] : ''; }; who = `${nd.nodeName.toLowerCase()}${g('id') ? '#' + g('id') : ''}${g('class') ? '.' + g('class').trim().split(/\s+/).join('.') : ''}`; } }
  console.log(`${String(n).padStart(5)}×  ${l.width}×${l.height}  ${who}`); }
ws.close();
