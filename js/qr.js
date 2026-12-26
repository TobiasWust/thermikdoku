// QR-Code ohne fremde Bibliothek: Text (Byte-Modus), Fehlerkorrektur M, Version 1 bis 10 (bis 213 Zeichen).
// qr(text) → { size, at(x, y) } ohne ruhigen Rand (den braucht der Aufrufer: 4 Felder).
const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5];

const raw = (v) => { let r = (16 * v + 128) * v + 64; if (v > 1) { const a = ((v / 7) | 0) + 2; r -= (25 * a - 10) * a - 55; if (v > 6) r -= 36; } return r >> 3; };
const dataLen = (v) => raw(v) - ECC[v] * BLOCKS[v];
const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((y >>> i) & 1) * x; } return z; };
function divisor(deg) {
  const r = new Array(deg).fill(0); r[deg - 1] = 1;
  for (let i = 0, root = 1; i < deg; i++, root = mul(root, 2)) for (let j = 0; j < deg; j++) { r[j] = mul(r[j], root); if (j + 1 < deg) r[j] ^= r[j + 1]; }
  return r;
}
function remainder(data, div) {
  const r = div.map(() => 0);
  for (const b of data) { const k = b ^ r.shift(); r.push(0); div.forEach((c, i) => { r[i] ^= mul(c, k); }); }
  return r;
}
const MASKS = [(x, y) => (x + y) % 2, (x, y) => y % 2, (x) => x % 3, (x, y) => (x + y) % 3, (x, y) => (((x / 3) | 0) + ((y / 2) | 0)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3), (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2];

export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)];
  let v = 1;
  while (v <= 10 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > dataLen(v) * 8) v++;
  if (v > 10) throw new Error('zu lang für einen QR-Code');
  // Daten
  const bits = [], put = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach((b) => put(b, 8));
  const cap = dataLen(v) * 8;
  put(0, Math.min(4, cap - bits.length)); put(0, (8 - (bits.length % 8)) % 8);
  for (let p = 0xec; bits.length < cap; p ^= 0xec ^ 0x11) put(p, 8);
  const data = Array.from({ length: cap / 8 }, (_, i) => bits.slice(i * 8, i * 8 + 8).reduce((a, b) => a * 2 + b, 0));
  // Blöcke mit Fehlerkorrektur, dann verschränkt
  const nb = BLOCKS[v], short = nb - (raw(v) % nb), len = (raw(v) / nb) | 0, div = divisor(ECC[v]), blocks = [];
  for (let i = 0, k = 0; i < nb; i++) { const d = data.slice(k, k += len - ECC[v] + (i < short ? 0 : 1)), e = remainder(d, div); if (i < short) d.push(null); blocks.push([...d, ...e]); }
  const code = [];
  for (let i = 0; i < blocks[0].length; i++) for (const b of blocks) if (b[i] !== null) code.push(b[i]);
  // Feste Muster
  const size = 17 + 4 * v, m = Array.from({ length: size }, () => new Array(size).fill(0)), fix = m.map((r) => r.slice());
  const set = (x, y, on) => { m[y][x] = on ? 1 : 0; fix[y][x] = 1; };
  for (let i = 0; i < size; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const d = Math.max(Math.abs(dx), Math.abs(dy)), x = cx + dx, y = cy + dy;
    if (x >= 0 && x < size && y >= 0 && y < size) set(x, y, d !== 2 && d !== 4);
  }
  const al = [];
  if (v > 1) { const n = ((v / 7) | 0) + 2, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2; for (let p = size - 7; al.length < n - 1; p -= step) al.unshift(p); al.unshift(6); }
  al.forEach((ax, i) => al.forEach((ay, j) => {
    if ((!i && !j) || (!i && j === al.length - 1) || (i === al.length - 1 && !j)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  const format = (mask) => { // M = 00
    let r = mask; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const f = ((mask << 10) | r) ^ 0x5412, b = (i) => (f >>> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, b(i));
    set(8, 7, b(6)); set(8, 8, b(7)); set(7, 8, b(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, b(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, b(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, b(i));
    set(8, size - 8, 1);
  };
  format(0);
  if (v > 6) {
    let r = v; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const f = (v << 12) | r;
    for (let i = 0; i < 18; i++) { const a = size - 11 + (i % 3), b = (i / 3) | 0; set(a, b, (f >>> i) & 1); set(b, a, (f >>> i) & 1); }
  }
  // Daten im Zickzack
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
      const x = right - j, y = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
      if (!fix[y][x] && k < code.length * 8) { m[y][x] = (code[k >>> 3] >>> (7 - (k & 7))) & 1; k++; }
    }
  }
  const flip = (mask) => { for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (!fix[y][x] && MASKS[mask](x, y) === 0) m[y][x] ^= 1; };
  const penalty = () => {
    let p = 0, dark = 0;
    for (const get of [(a, b) => m[a][b], (a, b) => m[b][a]]) for (let a = 0; a < size; a++) {
      let run = 1, row = '';
      for (let b = 0; b < size; b++) { row += get(a, b); if (b && get(a, b) === get(a, b - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; }
      for (const s of ['10111010000', '00001011101']) for (let i = row.indexOf(s); i >= 0; i = row.indexOf(s, i + 1)) p += 40;
    }
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) p += 3; }
    return p + 10 * Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size));
  };
  let best = 0, min = Infinity;
  for (let i = 0; i < 8; i++) { flip(i); format(i); const p = penalty(); if (p < min) { min = p; best = i; } flip(i); }
  flip(best); format(best);
  return { size, at: (x, y) => m[y][x] === 1 };
}
