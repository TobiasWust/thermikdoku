// Liefert einen Spielordner fürs Handy aus (über adb reverse). In game.js werden für die Messung die Party-Funktionen
// zusätzlich an window.thermikDebug gehängt (nur in dieser Auslieferung, nicht im Repo).
import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path';
const dir = process.argv[2], port = +(process.argv[3] || 8781);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(dir, p);
  if (!f.startsWith(dir) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404).end(); return; }
  let body = fs.readFileSync(f);
  if (p === '/js/game.js') body = Buffer.from(body.toString().replace('window.thermikDebug = { G, store };', 'window.thermikDebug = { G, store, fn: { showParty: (...a) => showParty(...a), showPrizes: (...a) => showPrizes(...a), confetti: (...a) => confetti(...a), burst: (...a) => burst(...a), pilots: () => PILOTS, items: () => ITEMS } };'));
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body);
}).listen(port, '127.0.0.1', () => console.log('bereit', port));
