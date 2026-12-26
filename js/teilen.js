// „Rätsel teilen“ nach dem Sieg: zeichnet das leere Rätsel als Seite zum Ausdrucken (A4) und gibt sie ans Teilen-Menü.
// Wird erst beim Antippen geladen. Die Lösung steht nie auf der Seite. QR-Code und Link öffnen genau dieses Rätsel (js/post.js).
// Karte wie auf den Druckseiten der Zweig-Idee „Thermik-Seite“ (js/karte.js), hier ohne eigene Schriften.
import { karte, gelaende, hoehenlinien, zeichneHoehen, windsack, kompass, PALETTEN } from './karte.js';
import { linkFor, encode, decode } from './post.js';
import { qr } from './qr.js';

const W = 210, H = 297, S = 1240 / W; // A4 in mm, 150 Punkte je Zoll
const FONT = 'ui-rounded, "SF Pro Rounded", "Nunito", "Varela Round", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(`Bild fehlt: ${src.slice(0, 60)}`)); i.src = src; });

/** Rätselseite als Leinwand. texts: { title, sub, rules: [3], more }, rtl */
export async function page(p, texts, { rtl = false } = {}) {
  const q = decode(encode(p)); // dieselbe Fassung, die beim Freund ankommt
  const pal = { ...PALETTEN.sommer, papier: '#fffdf7' }, seed = q.colorSeed, g = 158, rb = 6, x = (W - g) / 2, y = 62;
  const hills = hoehenlinien(gelaende(seed, W, H), -5, -5, W + 10, H + 10, 0.19);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * S}" height="${H * S}" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${pal.papier}"/>`
    + zeichneHoehen(hills, '#efe6cf') + karte({ p: q, x, y, groesse: g, pal, hoehen: hills, marken: rb })
    + windsack(rtl ? 34 : W - 20, 53, 30, pal) + kompass(rtl ? 60 : W - 50, 42, 8, pal) + '</svg>';
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
  const c = document.createElement('canvas'); c.width = Math.round(W * S); c.height = Math.round(H * S);
  const x2 = c.getContext('2d');
  try { x2.drawImage(await load(url), 0, 0, c.width, c.height); } finally { URL.revokeObjectURL(url); }
  x2.scale(S, S);
  x2.fillStyle = pal.tinte; x2.textBaseline = 'alphabetic'; x2.direction = rtl ? 'rtl' : 'ltr';
  const L = 20, R = W - 20, start = rtl ? R : L;
  x2.textAlign = 'start';
  const font = (px, w) => { x2.font = `${w} ${px}px ${FONT}`; };
  const fit = (text, px, max, w) => { font(px, w); const b = x2.measureText(text).width; if (b > max) font(px * max / b, w); };
  // Kopf
  font(5, 800); x2.fillStyle = pal.rot; x2.fillText('Thermikdoku', start, 20);
  x2.fillStyle = pal.tinte; fit(texts.title, 13, 122, 900); x2.fillText(texts.title, start, 36);
  fit(texts.sub, 5.6, 122, 700); x2.fillStyle = pal.leise; x2.fillText(texts.sub, start, 46);
  // Fuß: Regeln, QR-Code
  const code = qr(linkFor(q)), qs = 38, cell = qs / code.size, qx = rtl ? L : R - qs, qy = 235, rx = rtl ? R : L, rw = R - L - qs - 12;
  x2.fillStyle = '#fff'; x2.fillRect(qx - 4 * cell, qy - 4 * cell, qs + 8 * cell, qs + 8 * cell);
  x2.fillStyle = '#000';
  x2.save(); x2.setTransform(1, 0, 0, 1, 0, 0); // ganze Bildpunkte, sonst graue Fugen zwischen den Feldern
  const px = Math.floor(qs * S / code.size), ox = Math.round((qx + qs / 2) * S - px * code.size / 2), oy = Math.round((qy + qs / 2) * S - px * code.size / 2);
  for (let j = 0; j < code.size; j++) for (let i = 0; i < code.size; i++) if (code.at(i, j)) x2.fillRect(ox + i * px, oy + j * px, px, px);
  x2.restore();
  texts.rules.forEach((r, k) => {
    const cy = 243 + k * 11, dx = rtl ? -1 : 1;
    x2.beginPath(); x2.arc(rx + dx * 4, cy - 1.8, 4, 0, 7); x2.fillStyle = pal.gelb; x2.fill(); x2.lineWidth = 0.6; x2.strokeStyle = pal.tinte; x2.stroke();
    font(5.4, 900); x2.fillStyle = pal.tinte; x2.textAlign = 'center'; x2.fillText(String(k + 1), rx + dx * 4, cy + 0.2); x2.textAlign = 'start';
    fit(r, 5.6, rw - 12, 700); x2.fillText(r, rx + dx * 12, cy);
  });
  const icon = await load('icons/icon-192.png');
  x2.drawImage(icon, rtl ? R - 14 : L, 272, 14, 14);
  fit(texts.more, 4.8, rw - 18, 800); x2.fillStyle = pal.tinte; x2.fillText(texts.more, rtl ? R - 18 : L + 18, 278);
  font(4.6, 700); x2.fillStyle = pal.leise; x2.fillText('Google Play · App Store', rtl ? R - 18 : L + 18, 284.5);
  return c;
}

export const fileOf = (canvas) => new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(new File([b], 'thermikdoku.png', { type: 'image/png' })) : no(new Error('kein Bild'))), 'image/png'));

/** → 'shared' | 'cancel' | 'saved' (Rechner ohne Teilen-Menü: Bild gespeichert, Text mit Link kopiert) */
export async function send(file, text) {
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], text }); return 'shared'; } catch (e) { if (e?.name === 'AbortError') return 'cancel'; }
  }
  if (window.Werft?.app) { try { await navigator.share({ text }); return 'shared'; } catch { return 'cancel'; } }
  const url = URL.createObjectURL(file), a = Object.assign(document.createElement('a'), { href: url, download: file.name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  try { await navigator.clipboard.writeText(text); } catch { /* Zwischenablage gesperrt: das Bild trägt den QR-Code */ }
  return 'saved';
}
