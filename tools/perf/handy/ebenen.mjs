// Welche Ebenen werden in der Enthüllung immer wieder neu gezeichnet? node ebenen.mjs [pilot|schmuck]
const [what = 'pilot'] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const tabs = await (await fetch(`http://127.0.0.1:${process.env.PORT || 9223}/json`)).json();
const tab = tabs.find((t) => t.type === 'page');
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
let id = 0; const wait = new Map(); let layers = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } else if (d.method === 'LayerTree.layerTreeDidChange' && d.params.layers) layers = d.params.layers; };
const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expression) => { const r = await cdp('Runtime.evaluate', { expression, userGesture: true, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
await cdp('DOM.enable'); await cdp('LayerTree.enable');
await ev(what === 'pilot' ? `thermikDebug.fn.showParty(thermikDebug.fn.pilots()[2], () => {}), 1` : `thermikDebug.fn.showPrizes([{ id: 'fx:blueten' }], () => {}), 1`);
await sleep(8200);
const snap = () => new Map(layers.map((l) => [l.layerId, l]));
const a = snap(); await sleep(2000); const b = snap();
const rows = [];
for (const [k, l] of b) { const p0 = a.get(k)?.paintCount ?? 0; if (l.paintCount - p0 > 3) rows.push([l.paintCount - p0, l]); }
rows.sort((x, y) => y[0] - x[0]);
console.log(`Ebenen ${b.size}, davon in 2 s mehr als 3× neu gezeichnet: ${rows.length}`);
for (const [n, l] of rows.slice(0, 30)) {
  let who = '?';
  if (l.backendNodeId) { const d = await cdp('DOM.describeNode', { backendNodeId: l.backendNodeId }); const nd = d.result?.node; if (nd) { const at = nd.attributes || []; const g = (k) => { const i = at.indexOf(k); return i >= 0 ? at[i + 1] : ''; }; who = `${nd.nodeName.toLowerCase()}${g('id') ? '#' + g('id') : ''}${g('class') ? '.' + g('class').replace(/ /g, '.') : ''}${nd.pseudoType ? '::' + nd.pseudoType : ''}`; } }
  const why = (await cdp('LayerTree.compositingReasons', { layerId: l.layerId })).result?.compositingReasonIds?.join(',');
  console.log(`${String(n).padStart(4)}×  ${l.width}×${l.height}  ${who}  [${why}]`);
}
ws.close();
