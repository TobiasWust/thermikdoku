// Startbildschirm jedes Spiels 4 s beobachten: Was wird ständig neu gerastert, wie viele Grafik-Durchgänge braucht ein Bild?
// Dazu aus dem ganzen CSS (alle Bildschirme): scale direkt an einem <svg> ohne will-change (rastert jedes Bild neu;
// an Text, Bildern oder einer Hülle um das SVG nicht), filter in oder an Animationen (je Element ein Grafik-Durchgang).
// node alle.mjs <ordner>...   (Chrome mit --remote-debugging-port=9333; ZEIT=nacht setzt ?zeit=nacht)
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.svg': 'image/svg+xml', '.m4a': 'audio/mp4', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.wasm': 'application/wasm', '.glb': 'model/gltf-binary' };
const scan = () => {
  const kf = {}, use = [], will = [];
  const walk = (rules) => { for (const r of rules) {
    if (r instanceof CSSKeyframesRule) kf[r.name] = r.cssText;
    else if (r.style) { const names = r.style.animationName; if (names && names !== 'none') use.push([r.selectorText, names.split(', '), (r.style.animationIterationCount || '').split(', '), r.style.willChange]); if (r.style.willChange) will.push(r.selectorText); if (r.cssRules?.length) walk(r.cssRules); }
    else if (r.cssRules) walk(r.cssRules); } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch {} }
  const out = [];
  for (const [sel, names, iter, wc] of use) names.forEach((n, i) => { const k = kf[n] || '', inf = iter[i % iter.length] === 'infinite';
    if (/filter:/.test(k)) out.push(`filter in Keyframes: ${sel} (${n}${inf ? ', endlos' : ''})`);
    let svg = /svg[^\s]*$/.test(sel); try { svg ||= [...document.querySelectorAll(sel)].some((e) => e.tagName === 'svg'); } catch {}
    if (svg && /scale/.test(k) && !/transform/.test(wc) && !will.some((w) => w.split(', ').some((x) => sel.split(', ').includes(x)))) out.push(`scale am SVG ohne will-change: ${sel} (${n}${inf ? ', endlos' : ''})`); });
  for (const d of document.querySelectorAll('dialog[open]')) out.push(`offener Dialog beim Messen: ${d.id || d.className}`);
  for (const a of document.getAnimations()) { const t = a.effect?.target; if (!t || a.effect.pseudoElement) continue; const f = getComputedStyle(t).filter; if (f !== 'none') out.push(`filter an bewegtem Element: ${t.tagName.toLowerCase()}.${t.getAttribute('class')} (${f.slice(0, 50)})`); if (t.tagName === 'svg' && getComputedStyle(t).overflow === 'visible') out.push(`bewegtes SVG mit overflow visible: ${t.getAttribute('class')}`); }
  return [...new Set(out)];
};
for (const dir of process.argv.slice(2)) {
  const srv = http.createServer((q, r) => { let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html'; const f = path.join(dir, p); if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(fs.readFileSync(f)); });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r)); const port = srv.address().port;
  const tab = await (await fetch(`http://127.0.0.1:9333/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => ws.onopen = r);
  let id = 0, done; const wait = new Map(), chunks = []; let layers = []; const all = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } else if (d.method === 'LayerTree.layerTreeDidChange' && d.params.layers) { layers = d.params.layers; for (const l of layers) all.set(String(l.layerId), l); } else if (d.method === 'Tracing.dataCollected') chunks.push(...d.params.value); else if (d.method === 'Tracing.tracingComplete') done?.(); };
  const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await cdp('Page.enable'); await cdp('DOM.enable'); await cdp('Network.enable'); await cdp('Network.setBypassServiceWorker', { bypass: true });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 2.625, mobile: true });
  await cdp('Page.navigate', { url: `http://127.0.0.1:${port}/?splash=0${process.env.ZEIT ? `&zeit=${process.env.ZEIT}` : ''}` }); await sleep(6000);
  await cdp('Runtime.evaluate', { expression: `document.querySelectorAll('dialog[open]').forEach((d) => d.close())` }); await sleep(800); // Begrüßung zu, sonst ruht das Spiel dahinter
  await cdp('LayerTree.enable'); await sleep(300); // erst jetzt: Vor dem Laden eingeschaltet, kennt die Liste die Ebenen der Seite nicht
  await cdp('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['cc', 'devtools.timeline', 'viz', 'disabled-by-default-viz.quads'], recordMode: 'recordUntilFull' } });
  await sleep(4000);
  await new Promise((r) => { done = r; cdp('Tracing.end'); });
  const cnt = new Map(); for (const e of chunks) if (e.name === 'RasterTask' && e.ph === 'X') { const k = String(e.args?.tileData?.layerId); cnt.set(k, (cnt.get(k) || 0) + 1); }
  const total = [...cnt.values()].reduce((a, b) => a + b, 0); const rows = [];
  for (const [k, n] of [...cnt].sort((x, y) => y[1] - x[1]).slice(0, 4)) { if (n < 12) continue; const l = all.get(k); let who = '?';
    if (l?.backendNodeId) { const nd = (await cdp('DOM.describeNode', { backendNodeId: l.backendNodeId })).result?.node; if (nd) { const at = nd.attributes || []; const g = (q) => { const i = at.indexOf(q); return i >= 0 ? at[i + 1] : ''; }; who = `${nd.nodeName.toLowerCase()}${g('id') ? '#' + g('id') : ''}${g('class') ? '.' + g('class').trim().split(/\s+/).join('.') : ''}`; } }
    rows.push(`${n}× ${l ? l.width + '×' + l.height : ''} ${who}`); }
  let frames = 0, passes = 0, quads = 0; const walk = (o) => { if (!o || typeof o !== 'object') return; if (Array.isArray(o.quad_list)) { passes++; quads += o.quad_list.length; } for (const v of Object.values(o)) walk(v); };
  for (const e of chunks) if (e.args && JSON.stringify(e.args).includes('quad_list')) { frames++; walk(e.args); }
  const css = (await cdp('Runtime.evaluate', { returnByValue: true, expression: `(${scan})()` })).result?.result?.value || [];
  console.log(`${path.basename(dir).padEnd(16)} ${String(total).padStart(5)} Raster in 4 s, ${frames ? (passes / frames).toFixed(1) : '-'} Durchgänge und ${frames ? Math.round(quads / frames) : '-'} Flächen je Bild (${frames} Bilder) ${rows.length ? '→ ' + rows.join(' | ') : ''}`);
  for (const c of css) console.log('      ' + c);
  ws.close(); await fetch(`http://127.0.0.1:9333/json/close/${tab.id}`); srv.close(); srv.closeAllConnections(); // sonst bleibt das Skript am Ende hängen
}
