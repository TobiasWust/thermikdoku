// Was wird im ruhenden Spiel immer wieder neu gerastert (auch ohne neues Zeichnen)? node ruheraster.mjs <tag|nacht|morgen|abend> <start|spiel>
const [zeit = 'tag', wo = 'start'] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tabs = await (await fetch(`http://127.0.0.1:${process.env.PORT || 9333}/json`)).json();
const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl); await new Promise((r) => ws.onopen = r);
let id = 0, done; const wait = new Map(), chunks = []; let layers = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } else if (d.method === 'LayerTree.layerTreeDidChange' && d.params.layers) layers = d.params.layers; else if (d.method === 'Tracing.dataCollected') chunks.push(...d.params.value); else if (d.method === 'Tracing.tracingComplete') done?.(); };
const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => (await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
await cdp('Page.enable'); await cdp('DOM.enable'); await cdp('LayerTree.enable');
await cdp('Page.navigate', { url: 'http://localhost:8781/kit/kit.json' }); await sleep(800);
await ev(`(localStorage.setItem('thermikdoku:settings', JSON.stringify({ lang: 'de', autoX: true })), localStorage.setItem('thermikdoku:save', JSON.stringify({ seenHelp: true, xp: 300, stats: { leicht: { solved: 3, best: 40, perfect: 1 } }, tut: { started: true, done: true, won: false, sent: [] }, rang: { got: 3, own: ['gast:ballons'], use: { gast: 'gast:ballons' } } })), 1)`);
await cdp('Page.navigate', { url: `http://localhost:8781/?splash=0&frame=0&zeit=${zeit}#debug` }); await sleep(4500);
if (wo === 'spiel') { await ev(`document.querySelector('[data-diff="leicht"]').click(), 1`); await sleep(3500); }
await cdp('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['cc', 'devtools.timeline'], recordMode: 'recordUntilFull' } });
await sleep(4000);
await new Promise((r) => { done = r; cdp('Tracing.end'); });
const cnt = new Map(); for (const e of chunks) if (e.name === 'RasterTask' && e.ph === 'X') { const k = String(e.args?.tileData?.layerId); cnt.set(k, (cnt.get(k) || 0) + 1); }
console.log(`${zeit}/${wo}: ${[...cnt.values()].reduce((a, b) => a + b, 0)} Raster-Aufträge in 4 s`);
for (const [k, n] of [...cnt].sort((x, y) => y[1] - x[1]).slice(0, 6)) { const l = layers.find((l) => String(l.layerId) === k); let who = '?';
  if (l?.backendNodeId) { const nd = (await cdp('DOM.describeNode', { backendNodeId: l.backendNodeId })).result?.node; if (nd) { const at = nd.attributes || []; const g = (q) => { const i = at.indexOf(q); return i >= 0 ? at[i + 1] : ''; }; who = `${nd.nodeName.toLowerCase()}${g('id') ? '#' + g('id') : ''}${g('class') ? '.' + g('class').trim().split(/\s+/).join('.') : ''}`; } }
  console.log(`  ${String(n).padStart(4)}×  ${l ? l.width + '×' + l.height : ''} ${who}`); }
ws.close();
