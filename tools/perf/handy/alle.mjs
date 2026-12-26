// Startbildschirm jedes Spiels 4 s beobachten: Was wird ständig neu gerastert? node alle.mjs <ordner>...
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
for (const dir of process.argv.slice(2)) {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(dir, p); if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(fs.readFileSync(f)); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const tab = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => ws.onopen = r);
  let id = 0, done; const wait = new Map(), chunks = []; let layers = [];
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } else if (d.method === 'LayerTree.layerTreeDidChange' && d.params.layers) layers = d.params.layers; else if (d.method === 'Tracing.dataCollected') chunks.push(...d.params.value); else if (d.method === 'Tracing.tracingComplete') done?.(); };
  const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp('Page.enable'); await cdp('DOM.enable'); await cdp('LayerTree.enable'); await cdp('Network.enable'); await cdp('Network.setBypassServiceWorker', { bypass: true });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 2.625, mobile: true });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${port}/?splash=0` }); await sleep(6000);
  await cdp('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['cc', 'devtools.timeline'], recordMode: 'recordUntilFull' } });
  await sleep(4000);
  await new Promise((r) => { done = r; cdp('Tracing.end'); });
  const cnt = new Map(); for (const e of chunks) if (e.name === 'RasterTask' && e.ph === 'X') { const k = String(e.args?.tileData?.layerId); cnt.set(k, (cnt.get(k) || 0) + 1); }
  const total = [...cnt.values()].reduce((a, b) => a + b, 0); const rows = [];
  for (const [k, n] of [...cnt].sort((x, y) => y[1] - x[1]).slice(0, 4)) { if (n < 12) continue; const l = layers.find((l) => String(l.layerId) === k); let who = '?';
    if (l?.backendNodeId) { const nd = (await cdp('DOM.describeNode', { backendNodeId: l.backendNodeId })).result?.node; if (nd) { const at = nd.attributes || []; const g = (q) => { const i = at.indexOf(q); return i >= 0 ? at[i + 1] : ''; }; who = `${nd.nodeName.toLowerCase()}${g('id') ? '#' + g('id') : ''}${g('class') ? '.' + g('class').trim().split(/\s+/).join('.') : ''}`; } }
    rows.push(`${n}× ${l ? l.width + '×' + l.height : ''} ${who}`); }
  console.log(`${path.basename(dir).padEnd(16)} ${String(total).padStart(5)} Raster in 4 s ${rows.length ? '→ ' + rows.join(' | ') : ''}`);
  ws.close(); await fetch(`http://127.0.0.1:9333/json/close/${tab.id}`); srv.close();
}
