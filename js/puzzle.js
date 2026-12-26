// Thermikdoku – Puzzle-Generator & Solver
// Regeln: genau ein Schirm pro Reihe, Spalte und Zone; Schirme berühren sich nicht (auch nicht diagonal).

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Zufällige Permutation, bei der benachbarte Reihen nicht in benachbarten Spalten liegen
function randomPlacement(n, rng) {
  const pos = new Array(n);
  const used = new Array(n).fill(false);
  function rec(r) {
    if (r === n) return true;
    const cols = shuffle([...Array(n).keys()], rng);
    for (const c of cols) {
      if (used[c]) continue;
      if (r > 0 && Math.abs(pos[r - 1] - c) <= 1) continue;
      used[c] = true; pos[r] = c;
      if (rec(r + 1)) return true;
      used[c] = false;
    }
    return false;
  }
  rec(0);
  return pos;
}

// Gewicht der Meereszone je Brettbreite: Sie bedeckt damit im Schnitt rund ein Drittel des Bretts
const SEA_WEIGHT = 0.45;

const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

// sea = Zone, die viel schneller wächst als alle anderen und sich wie ein Meer um sie legt (−1 = keine)
function growRegions(n, placement, rng, sea = -1) {
  const regions = new Int8Array(n * n).fill(-1);
  for (let r = 0; r < n; r++) regions[r * n + placement[r]] = r;
  const weights = Array.from({ length: n }, () => 0.45 + rng() * 1.1);
  if (sea >= 0) weights[sea] = SEA_WEIGHT * n;
  let remaining = n * n - n;
  while (remaining > 0) {
    // Frontier pro Region sammeln
    const frontier = Array.from({ length: n }, () => []);
    for (let i = 0; i < n * n; i++) {
      if (regions[i] !== -1) continue;
      const r = (i / n) | 0, c = i % n;
      for (const [dr, dc] of DIRS) {
        const rr = r + dr, cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
        const g = regions[rr * n + cc];
        if (g !== -1) frontier[g].push(i);
      }
    }
    let total = 0;
    for (let g = 0; g < n; g++) if (frontier[g].length) total += weights[g];
    let pick = rng() * total, g = 0;
    for (; g < n; g++) {
      if (!frontier[g].length) continue;
      pick -= weights[g];
      if (pick <= 0) break;
    }
    if (g >= n) g = frontier.findIndex((f) => f.length);
    const f = frontier[g];
    regions[f[Math.floor(rng() * f.length)]] = g;
    remaining--;
  }
  return regions;
}

// Zählt Lösungen (bis limit). Wählt immer die Reihe, Spalte oder Zone mit den
// wenigsten freien Plätzen – so bleibt die Suche auch bei 12×12 schnell.
export function solve(regions, n, limit = 2) {
  const N = n * n;
  const sols = [];
  const cand = new Uint8Array(N).fill(1);
  const units = [];
  for (let r = 0; r < n; r++) units.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) units.push(Array.from({ length: n }, (_, r) => r * n + c));
  const zones = Array.from({ length: n }, () => []);
  for (let i = 0; i < N; i++) zones[regions[i]].push(i);
  units.push(...zones);
  const used = new Uint8Array(units.length);
  const pos = new Array(n);
  const trail = [];
  function place(i) {
    const r = (i / n) | 0, c = i % n;
    const mark = trail.length;
    const kill = (j) => { if (cand[j]) { cand[j] = 0; trail.push(j); } };
    for (const j of units[r]) kill(j);
    for (const j of units[n + c]) kill(j);
    for (const j of zones[regions[i]]) kill(j);
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && cc >= 0 && rr < n && cc < n) kill(rr * n + cc);
    }
    used[r] = used[n + c] = used[2 * n + regions[i]] = 1;
    pos[r] = c;
    return mark;
  }
  function unplace(i, mark) {
    const r = (i / n) | 0, c = i % n;
    while (trail.length > mark) cand[trail.pop()] = 1;
    used[r] = used[n + c] = used[2 * n + regions[i]] = 0;
  }
  function rec(placed) {
    if (sols.length >= limit) return;
    if (placed === n) { sols.push(pos.slice()); return; }
    let best = -1, bestCount = Infinity;
    for (let u = 0; u < units.length; u++) {
      if (used[u]) continue;
      let k = 0;
      for (const j of units[u]) k += cand[j];
      if (k === 0) return; // Sackgasse
      if (k < bestCount) { bestCount = k; best = u; if (k === 1) break; }
    }
    for (const i of units[best].filter((j) => cand[j])) {
      const mark = place(i);
      rec(placed + 1);
      unplace(i, mark);
      if (sols.length >= limit) return;
    }
  }
  rec(0);
  return sols;
}

function connectedWithout(regions, n, g, skip) {
  let start = -1, count = 0;
  for (let i = 0; i < n * n; i++) {
    if (i !== skip && regions[i] === g) { count++; if (start < 0) start = i; }
  }
  if (count === 0) return false;
  const seen = new Uint8Array(n * n);
  const stack = [start]; seen[start] = 1; let reached = 0;
  while (stack.length) {
    const i = stack.pop(); reached++;
    const r = (i / n) | 0, c = i % n;
    for (const [dr, dc] of DIRS) {
      const rr = r + dr, cc = c + dc;
      if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
      const j = rr * n + cc;
      if (j === skip || seen[j] || regions[j] !== g) continue;
      seen[j] = 1; stack.push(j);
    }
  }
  return reached === count;
}

export function generatePuzzle(n, seed, { sea = false } = {}) {
  const rng = mulberry32(seed);
  for (let attempt = 0; attempt < 200; attempt++) {
    const placement = randomPlacement(n, rng);
    const regions = growRegions(n, placement, rng, sea ? Math.floor(rng() * n) : -1);
    for (let iter = 0; iter < 500; iter++) {
      const sols = solve(regions, n, 2);
      if (sols.length === 1) {
        return { n, regions, solution: placement, colorSeed: Math.floor(rng() * 1e9) };
      }
      // Ein Feld einer anderen Lösung in eine Nachbarzone schieben, damit diese Lösung wegfällt.
      // Klappt das bei der ersten anderen Lösung nirgends, weitere Lösungen durchprobieren.
      const tryAlt = (alt) => {
        const rows = shuffle([...Array(n).keys()].filter((r) => alt[r] !== placement[r]), rng);
        for (const r of rows) {
          const cell = r * n + alt[r];
          const A = regions[cell];
          const c = alt[r];
          const neigh = [];
          for (const [dr, dc] of DIRS) {
            const rr = r + dr, cc = c + dc;
            if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
            const B = regions[rr * n + cc];
            if (B !== A && !neigh.includes(B)) neigh.push(B);
          }
          if (!neigh.length || !connectedWithout(regions, n, A, cell)) continue;
          regions[cell] = neigh[Math.floor(rng() * neigh.length)];
          return true;
        }
        return false;
      };
      const isAlt = (s) => s.some((c, r) => c !== placement[r]);
      let moved = tryAlt(sols.find(isAlt));
      // (lohnt sich erst bei großen Feldern, kleine starten lieber neu)
      if (!moved && n >= 11) for (const alt of solve(regions, n, 24).filter(isAlt)) if ((moved = tryAlt(alt))) break;
      if (!moved) break;
    }
  }
  throw new Error('Kein Puzzle gefunden');
}

// =====================================================================
// Musterkarten: Ab und zu bilden die Farbzonen eine erkennbare Form
// (Spirale, lange Streifen, Treppe, Zielscheibe). Das Spiel sagt nichts
// dazu – man soll es selbst entdecken. Damit das Rätsel eindeutig wird,
// dürfen nur wenige Felder vom Muster abweichen.
// =====================================================================

export const PATTERNS = ['spiral', 'stripes', 'stairs', 'rings'];

// Weg durch alle Felder so in n Stücke schneiden, dass jedes Stück genau
// einen Schirm der geplanten Lösung enthält. Der Schnitt liegt zufällig zwischen
// zwei Schirmen; mit Wahrscheinlichkeit snap an einer „schönen“ Stelle des Wegs
// (Reihenende, Diagonalenende), damit das Muster sauberer aussieht.
function cutPathAt(n, path, placement, rng, breaks = null, snap = 0) {
  const isP = new Uint8Array(n * n);
  for (let r = 0; r < n; r++) isP[r * n + placement[r]] = 1;
  const hits = [];
  path.forEach((cell, k) => { if (isP[cell]) hits.push(k); });
  const cuts = [];
  for (let g = 0; g < n - 1; g++) {
    const a = hits[g] + 1, b = hits[g + 1]; // Schnitt k: ab k gehört alles zum nächsten Stück
    const nice = breaks ? breaks.filter((k) => k >= a && k <= b) : [];
    if (nice.length && rng() < snap) cuts.push(nice[Math.floor(rng() * nice.length)]);
    else {
      const gap = b - a + 1;
      cuts.push(Math.min(b, a + Math.floor(gap / 4 + rng() * gap / 2)));
    }
  }
  const regions = new Int8Array(n * n);
  let g = 0;
  for (let k = 0; k < path.length; k++) {
    while (g < n - 1 && k >= cuts[g]) g++;
    regions[path[k]] = g;
  }
  return regions;
}

// Spirale von außen nach innen
function spiralPath(n) {
  const path = [];
  let top = 0, left = 0, bottom = n - 1, right = n - 1;
  while (top <= bottom && left <= right) {
    for (let c = left; c <= right; c++) path.push(top * n + c);
    for (let r = top + 1; r <= bottom; r++) path.push(r * n + right);
    if (top < bottom) for (let c = right - 1; c >= left; c--) path.push(bottom * n + c);
    if (left < right) for (let r = bottom - 1; r > top; r--) path.push(r * n + left);
    top++; left++; bottom--; right--;
  }
  return path;
}

// Schlangenlinie Reihe für Reihe → lange, gerade Streifen
function snakePath(n) {
  const path = [];
  for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) path.push(r * n + (r % 2 ? n - 1 - k : k));
  return path;
}

// Zickzack über die Diagonalen (r + c) → Stücke davon sind schräge Treppen.
// Nicht jedes Stück hängt zusammen; das prüft später allConnected.
function zigzagPath(n) {
  const path = [];
  for (let d = 0; d <= 2 * n - 2; d++) {
    const lo = Math.max(0, d - n + 1), hi = Math.min(d, n - 1);
    for (let k = 0; k <= hi - lo; k++) {
      const r = d % 2 ? hi - k : lo + k;
      path.push(r * n + (d - r));
    }
  }
  return path;
}

// Ringe um die Mitte, jeweils als geschlossener Weg im Uhrzeigersinn
function ringPaths(n) {
  const rings = [];
  for (let k = 0; k < Math.ceil(n / 2); k++) {
    if (n - 2 * k === 1) { rings.push([k * n + k]); break; }
    const ring = [];
    for (let c = k; c < n - k; c++) ring.push(k * n + c);
    for (let r = k + 1; r < n - k; r++) ring.push(r * n + (n - 1 - k));
    for (let c = n - 2 - k; c >= k; c--) ring.push((n - 1 - k) * n + c);
    for (let r = n - 2 - k; r > k; r--) ring.push(r * n + k);
    rings.push(ring);
  }
  return rings;
}

// Zonen nach Muster bauen, passend zur geplanten Lösung (oder null, wenn sie nicht passt)
function patternRegions(kind, n, placement, rng) {
  const N = n * n;
  if (kind === 'spiral') return cutPathAt(n, spiralPath(n), placement, rng);
  // Streifen: oft an Reihenenden schneiden → lange Gerade
  const rowEnds = Array.from({ length: n - 1 }, (_, r) => (r + 1) * n);
  if (kind === 'stripes') return cutPathAt(n, snakePath(n), placement, rng, rowEnds, 0.5);
  if (kind === 'stairs') {
    // Treppen: an Diagonalenenden schneiden, sonst hängen die Stücke kaum zusammen
    const ends = [];
    for (let d = 1, k = 0; d <= 2 * n - 2; d++) { k += Math.min(d, n, 2 * n - d); ends.push(k); }
    return cutPathAt(n, zigzagPath(n), placement, rng, ends, 0.9);
  }
  // 'rings' (Zielscheibe): jeder Ring wird zwischen seinen Schirmen in Bögen geteilt
  const isP = new Uint8Array(N);
  for (let r = 0; r < n; r++) isP[r * n + placement[r]] = 1;
  const regions = new Int8Array(N);
  let g = 0, center = -1;
  for (const ring of ringPaths(n)) {
    const hits = [];
    ring.forEach((cell, k) => { if (isP[cell]) hits.push(k); });
    if (!hits.length) {
      // Einzelnes Mittelfeld ohne Schirm gehört zur Zone darüber; andere Ringe brauchen einen Schirm
      if (ring.length === 1) { center = ring[0]; continue; }
      return null;
    }
    const L = ring.length, h = hits.length;
    // Grenze nach jedem Schirm zufällig in der Lücke zum nächsten
    const cutAfter = hits.map((k, j) => {
      const gap = (hits[(j + 1) % h] - k + L) % L || L;
      return (k + 1 + Math.floor(rng() * gap)) % L;
    });
    for (let j = 0; j < h; j++) {
      // Bogen j läuft von der Grenze des vorigen Schirms bis vor die eigene Grenze
      let k = h === 1 ? 0 : cutAfter[(j - 1 + h) % h];
      const end = h === 1 ? L : cutAfter[j];
      let steps = 0;
      do { regions[ring[k]] = g + j; k = (k + 1) % L; steps++; } while (k !== end % L && steps < L);
    }
    g += h;
  }
  if (center >= 0) regions[center] = regions[center - n];
  return g === n ? regions : null;
}

// Zufällig drehen und spiegeln, damit nicht jede Spirale gleich läuft
function transform(regions, n, t) {
  const out = new Int8Array(n * n);
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
    let rr = r, cc = c;
    if (t & 1) cc = n - 1 - cc;
    if (t & 2) rr = n - 1 - rr;
    if (t & 4) [rr, cc] = [cc, rr];
    out[rr * n + cc] = regions[r * n + c];
  }
  return out;
}

function allConnected(regions, n) {
  for (let g = 0; g < n; g++) if (!connectedWithout(regions, n, g, -1)) return false;
  return true;
}

// Versucht ein eindeutiges Rätsel, dessen Zonen einem Muster folgen.
// Gibt null zurück, wenn sich das Muster nicht mit wenigen Änderungen eindeutig machen lässt.
export function generatePatternPuzzle(n, kind, seed, tries = 150) {
  const rng = mulberry32(seed);
  const maxMoves = Math.max(2, Math.round(n * n * 0.1));
  let best = null;
  for (let attempt = 0; attempt < tries; attempt++) {
    const placement = randomPlacement(n, rng);
    let regions = patternRegions(kind, n, placement, rng);
    if (!regions || !allConnected(regions, n)) continue;
    let sols = solve(regions, n, 2);
    let moves = 0;
    const limit = best ? best.moves - 1 : maxMoves;
    while (sols.length > 1 && moves < limit) {
      // Ein Feld der anderen Lösung in eine Nachbarzone schieben (wie in generatePuzzle)
      const alt = sols.find((s) => s.some((c, r) => c !== placement[r]));
      const rows = shuffle([...Array(n).keys()].filter((r) => alt[r] !== placement[r]), rng);
      let moved = false;
      for (const r of rows) {
        const c = alt[r], cell = r * n + c, A = regions[cell];
        const neigh = [];
        for (const [dr, dc] of DIRS) {
          const rr = r + dr, cc = c + dc;
          if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
          const B = regions[rr * n + cc];
          if (B !== A && !neigh.includes(B)) neigh.push(B);
        }
        if (!neigh.length || !connectedWithout(regions, n, A, cell)) continue;
        regions[cell] = neigh[Math.floor(rng() * neigh.length)];
        moved = true; break;
      }
      if (!moved) break;
      moves++;
      sols = solve(regions, n, 2);
    }
    if (sols.length !== 1) continue;
    best = { regions, moves };
    // Wenige Abweichungen reichen – dann nicht weitersuchen
    if (moves <= Math.round(n * n * 0.03)) break;
  }
  if (!best) return null;
  const regions = transform(best.regions, n, Math.floor(rng() * 8));
  return { n, regions, solution: solve(regions, n, 1)[0], colorSeed: Math.floor(rng() * 1e9), pattern: kind, moves: best.moves };
}

// =====================================================================
// Logik-Löser: löst wie ein Mensch, Schritt für Schritt, ohne Raten.
// Techniken (aufsteigend schwer):
//  1 single   – eine Reihe/Spalte/Zone hat nur noch einen freien Platz
//  2 confine  – Zone liegt ganz in einer Reihe/Spalte (oder umgekehrt)
//  3 block    – ein Schirm hier würde eine andere Einheit komplett blockieren
//  4 subset   – k Zonen passen nur in k Reihen/Spalten (oder umgekehrt)
//  5 probe    – Probeflug: ein Schirm hier führt zwangsläufig zum Widerspruch
// =====================================================================

export const TECH_NAMES = ['', 'Einzelplatz', 'Eingesperrt', 'Blockade', 'Gruppen', 'Probeflug'];

function buildUnits(n, regions) {
  const units = [];
  for (let r = 0; r < n; r++) units.push({ kind: 'row', idx: r, cells: Array.from({ length: n }, (_, c) => r * n + c) });
  for (let c = 0; c < n; c++) units.push({ kind: 'col', idx: c, cells: Array.from({ length: n }, (_, r) => r * n + c) });
  for (let g = 0; g < n; g++) {
    const cells = [];
    for (let i = 0; i < n * n; i++) if (regions[i] === g) cells.push(i);
    units.push({ kind: 'zone', idx: g, cells });
  }
  return units;
}

export function createLogicState(n, regions) {
  return {
    n, regions,
    units: buildUnits(n, regions),
    cand: new Uint8Array(n * n).fill(1),
    placed: new Uint8Array(n * n),
    count: 0,
  };
}

function cloneState(st) {
  return { ...st, cand: st.cand.slice(), placed: st.placed.slice() };
}

export function conflicts(n, regions, a, b) {
  const ar = (a / n) | 0, ac = a % n, br = (b / n) | 0, bc = b % n;
  return ar === br || ac === bc || regions[a] === regions[b] || (Math.abs(ar - br) <= 1 && Math.abs(ac - bc) <= 1);
}

export function placeIn(st, i) {
  const { n, regions } = st;
  st.placed[i] = 1; st.count++;
  for (let j = 0; j < n * n; j++) if (st.cand[j] && conflicts(n, regions, i, j)) st.cand[j] = 0;
  st.cand[i] = 0;
}

function unitOpen(st, u) { return !u.cells.some((i) => st.placed[i]); }
function unitCands(st, u) { return u.cells.filter((i) => st.cand[i]); }
function unitOf(st, kind, idx) {
  const n = st.n;
  return st.units[(kind === 'row' ? 0 : kind === 'col' ? n : 2 * n) + idx];
}
const keyOf = (n, kind, i) => (kind === 'row' ? (i / n) | 0 : kind === 'col' ? i % n : null);

function contradiction(st) {
  for (const u of st.units) if (unitOpen(st, u) && unitCands(st, u).length === 0) return u;
  return null;
}

function* combos(arr, k, start = 0, acc = []) {
  if (acc.length === k) { yield acc.slice(); return; }
  for (let i = start; i < arr.length; i++) { acc.push(arr[i]); yield* combos(arr, k, i + 1, acc); acc.pop(); }
}

export function nextLogicStep(st, maxTech = 5) {
  const { n, regions } = st;
  const open = st.units.filter((u) => unitOpen(st, u));

  // 1 – Einzelplatz
  for (const u of open) {
    const cs = unitCands(st, u);
    if (cs.length === 1) return { tech: 1, place: cs[0], units: [u] };
  }
  if (maxTech < 2) return null;

  // 2 – Eingesperrt
  for (const u of open) {
    const cs = unitCands(st, u);
    if (!cs.length) continue;
    const targets = [];
    if (u.kind === 'zone') {
      for (const kind of ['row', 'col']) {
        const k0 = keyOf(n, kind, cs[0]);
        if (cs.every((i) => keyOf(n, kind, i) === k0)) targets.push(unitOf(st, kind, k0));
      }
    } else {
      const g = regions[cs[0]];
      if (cs.every((i) => regions[i] === g)) targets.push(unitOf(st, 'zone', g));
    }
    for (const t of targets) {
      const elim = t.cells.filter((i) => st.cand[i] && !u.cells.includes(i));
      if (elim.length) return { tech: 2, elim, units: [u], target: t };
    }
  }
  if (maxTech < 3) return null;

  // 3 – Blockade
  for (let c = 0; c < n * n; c++) {
    if (!st.cand[c]) continue;
    for (const u of open) {
      if (u.cells.includes(c)) continue;
      const cs = unitCands(st, u);
      if (cs.length && cs.every((j) => conflicts(n, regions, c, j))) return { tech: 3, elim: [c], units: [u] };
    }
  }
  if (maxTech < 4) return null;

  // 4 – Gruppen (k Einheiten passen nur in k andere Einheiten)
  const pairs = [['zone', 'row'], ['zone', 'col'], ['row', 'zone'], ['col', 'zone'], ['row', 'col'], ['col', 'row']];
  const maxK = Math.min(4, n - 2);
  for (let k = 2; k <= maxK; k++) {
    for (const [from, to] of pairs) {
      const srcs = open.filter((u) => u.kind === from);
      if (srcs.length <= k) continue;
      for (const group of combos(srcs, k)) {
        const keys = new Set();
        let ok = true;
        for (const u of group) {
          for (const i of unitCands(st, u)) {
            keys.add(to === 'zone' ? regions[i] : keyOf(n, to, i));
            if (keys.size > k) { ok = false; break; }
          }
          if (!ok) break;
        }
        if (!ok || keys.size !== k) continue;
        const inGroup = new Set(group.flatMap((u) => u.cells));
        const elim = [];
        for (const key of keys) {
          for (const i of unitOf(st, to, key).cells) if (st.cand[i] && !inGroup.has(i)) elim.push(i);
        }
        if (elim.length) return { tech: 4, elim, units: group, k, from, to };
      }
    }
  }
  if (maxTech < 5) return null;

  // 5 – Probeflug
  for (let c = 0; c < n * n; c++) {
    if (!st.cand[c]) continue;
    const t = cloneState(st);
    placeIn(t, c);
    let bad = contradiction(t);
    let guard = 0;
    while (!bad && t.count < n && guard++ < 4 * n * n) {
      const s = nextLogicStep(t, 3);
      if (!s) break;
      applyStep(t, s);
      bad = contradiction(t);
    }
    if (bad) return { tech: 5, elim: [c], units: [bad] };
  }
  return null;
}

export function applyStep(st, step) {
  if (step.place != null) placeIn(st, step.place);
  else for (const i of step.elim) st.cand[i] = 0;
}

// Bewertet ein Rätsel: welche Techniken sind nötig?
export function gradePuzzle(n, regions) {
  const st = createLogicState(n, regions);
  const counts = [0, 0, 0, 0, 0, 0];
  let maxTech = 0, steps = 0;
  while (st.count < n) {
    if (contradiction(st)) return { ok: false };
    const s = nextLogicStep(st, 5);
    if (!s) return { ok: false };
    applyStep(st, s);
    counts[s.tech]++;
    maxTech = Math.max(maxTech, s.tech);
    if (++steps > 1000) return { ok: false };
  }
  // Punktzahl für Feinabstimmung
  const score = counts[2] * 1 + counts[3] * 3 + counts[4] * 8 + counts[5] * 15;
  return { ok: true, maxTech, counts, score };
}

// =====================================================================
// Schwierigkeitsstufen
// =====================================================================
export const DIFFICULTIES = {
  leicht:  { name: 'Leicht',  place: 'Übungshang', sizes: [5, 6],  minTech: 1, maxTech: 2, icons: 1 },
  mittel:  { name: 'Mittel',  place: 'Hausberg',   sizes: [6, 7],  minTech: 3, maxTech: 3, icons: 2 },
  schwer:  { name: 'Schwer',  place: 'Alpenpass',  sizes: [8],     minTech: 4, maxTech: 5, icons: 3 },
  experte: { name: 'Experte', place: 'Himalaya',   sizes: [9, 10], minTech: 4, maxTech: 5, minScore: 30, icons: 4 },
  expedition: { name: 'Expedition', place: 'Karakorum', sizes: [11, 12], minTech: 4, maxTech: 5, minScore: 40, icons: 4 },
};

// Erzeugt ein eindeutiges, rein logisch lösbares Rätsel der gewünschten Schwierigkeit.
// Etwa jedes fünfte Rätsel versucht zuerst eine Musterkarte (siehe generatePatternPuzzle).
export const PATTERN_CHANCE = 0.22;
// Etwa jedes zweite Rätsel ab 7×7 bekommt eine Meereszone (kleinere Bretter haben ohnehin eine große Zone).
export const SEA_CHANCE = 0.5;
const SEA_FROM = 7;
// Etwa jedes achte Rätsel in „Mittel“ ist ein großes Brett, das ganz ohne schwere Techniken aufgeht.
export const BIG_EASY_CHANCE = 0.15; // nach Abzug der Musterkarten, die zuerst gewürfelt werden, bleiben knapp 12 %
const BIG_EASY = { sizes: [9, 10], minTech: 2, maxTech: 2 };

function fitsDifficulty(d, g) {
  return g.ok && g.maxTech >= d.minTech && g.maxTech <= d.maxTech && (!d.minScore || g.score >= d.minScore);
}

function tryPattern(d, diffKey, rng, rounds) {
  for (let i = 0; i < rounds; i++) {
    const n = d.sizes[Math.floor(rng() * d.sizes.length)];
    const kind = PATTERNS[Math.floor(rng() * PATTERNS.length)];
    const p = generatePatternPuzzle(n, kind, Math.floor(rng() * 2 ** 31), n >= 9 ? 60 : 150);
    if (!p) continue;
    const g = gradePuzzle(n, p.regions);
    if (fitsDifficulty(d, g)) return { ...p, regions: Array.from(p.regions), difficulty: diffKey, grade: g };
  }
  return null;
}

// Großes, leichtes Brett für „Mittel“; mit Meer, weil dort ein Schritt viele Felder auf einmal streicht
function tryBigEasy(diffKey, rng, rounds) {
  for (let i = 0; i < rounds; i++) {
    const n = BIG_EASY.sizes[Math.floor(rng() * BIG_EASY.sizes.length)];
    let p;
    try { p = generatePuzzle(n, Math.floor(rng() * 2 ** 31), { sea: true }); } catch { continue; }
    const g = gradePuzzle(n, p.regions);
    if (fitsDifficulty(BIG_EASY, g)) return { ...p, regions: Array.from(p.regions), difficulty: diffKey, grade: g };
  }
  return null;
}

// Die ersten richtigen Rätsel nach dem Ersten Flug: immer 5×5. Bis zur zweiten Landung löst sich alles über
// „nur noch ein Feld frei“ (Technik 1), danach kommt „Zone liegt ganz in einer Reihe“ dazu (Technik 2).
export function generateFirstFlight(landings, seed) {
  const max = landings < 3 ? 1 : 2;
  const rng = mulberry32(seed);
  let spare = null;
  for (let k = 0; k < 150; k++) {
    let p;
    try { p = generatePuzzle(5, Math.floor(rng() * 2 ** 31)); } catch { continue; }
    const g = gradePuzzle(5, p.regions);
    if (!g.ok) continue;
    const out = { ...p, regions: Array.from(p.regions), difficulty: 'leicht', grade: g };
    if (g.maxTech <= max) return out;
    if (g.maxTech === 2) spare ||= out;
  }
  return spare || generateForDifficulty('leicht', seed);
}

// Gewitterflug: dieselbe Stufe, aber deutlich härter als sonst. min/max sind Punkte aus gradePuzzle, normal sind
// im Schnitt rund 15 (mittel) bzw. 50 bis 75 (ab schwer). Die Obergrenze hält Rätsel heraus, die nur noch mühsam sind.
// tries begrenzt die Suche; findet sich nichts Passendes, gilt das härteste gefundene.
export const STORMS = {
  mittel: { sizes: [7], min: 45, max: 90, tries: 400 },
  schwer: { sizes: [8], min: 90, max: 170, tries: 400 },
  experte: { sizes: [9, 10], min: 105, max: 200, tries: 150 },
  expedition: { sizes: [11], min: 90, max: 220, tries: 25, sea: 1 }, // mit Meer schneller gefunden
};
export function generateStorm(diffKey, seed) {
  const s = STORMS[diffKey], rng = mulberry32(seed ^ 0x57042);
  let best = null;
  for (let i = 0; i < s.tries; i++) {
    const n = s.sizes[Math.floor(rng() * s.sizes.length)];
    let p;
    try { p = generatePuzzle(n, Math.floor(rng() * 2 ** 31), { sea: rng() < (s.sea ?? SEA_CHANCE) }); } catch { continue; }
    const g = gradePuzzle(n, p.regions);
    if (!g.ok || g.score > s.max || (best && g.score <= best.grade.score)) continue;
    best = { ...p, regions: Array.from(p.regions), difficulty: diffKey, grade: g };
    if (g.score >= s.min) break;
  }
  return best || generateForDifficulty(diffKey, seed);
}

export function generateForDifficulty(diffKey, seed, opts = {}) {
  const d = DIFFICULTIES[diffKey];
  // Eigener Zufall für Muster, damit derselbe Seed ohne Muster das gleiche Rätsel wie früher gibt
  const prng = mulberry32(seed ^ 0x5a17e);
  // opts.pattern: true = Muster erzwingen (Test), false = nie. Expedition (11×11+) wird
  // fast nie eindeutig und kostet nur Zeit, darum dort keine Muster.
  const wantPattern = d.sizes[0] < 11 && (opts.pattern ?? prng() < PATTERN_CHANCE);
  if (wantPattern) {
    const p = tryPattern(d, diffKey, prng, opts.pattern ? 40 : 20);
    if (p) return p;
  }
  // Meer und große leichte Bretter: eigener Zufall wie bei den Mustern. pattern: false (Showcase) schaltet
  // beides mit ab, dort müssen die Seeds immer dasselbe Brett ergeben.
  const extras = opts.pattern !== false, xrng = mulberry32(seed ^ 0x3ea5);
  if (diffKey === 'mittel' && (opts.big ?? (extras && xrng() < BIG_EASY_CHANCE))) {
    const p = tryBigEasy(diffKey, xrng, 300);
    if (p) return p;
  }
  const sea = opts.sea ?? (extras && xrng() < SEA_CHANCE);
  const rng = mulberry32(seed);
  let fallback = null;
  for (let attempt = 0; attempt < 400; attempt++) {
    const n = d.sizes[Math.floor(rng() * d.sizes.length)];
    let p;
    try { p = generatePuzzle(n, Math.floor(rng() * 2 ** 31), { sea: sea && n >= SEA_FROM }); } catch { continue; }
    const g = gradePuzzle(n, p.regions);
    if (!g.ok) continue; // braucht Raten -> verwerfen
    const fits = fitsDifficulty(d, g);
    const out = { ...p, regions: Array.from(p.regions), difficulty: diffKey, grade: g };
    if (fits) return out;
    // nächstbeste Lösung merken (falls die Suche zu lange dauert)
    const dist = g.maxTech < d.minTech ? d.minTech - g.maxTech : g.maxTech > d.maxTech ? g.maxTech - d.maxTech : 0.5;
    if (!fallback || dist < fallback.dist) fallback = { dist, out };
  }
  return fallback.out;
}
