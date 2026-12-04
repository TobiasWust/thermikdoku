// Erster Flug: festes 5×5-Rätsel für den allerersten Start und die Coach-Marks dazu.
//
// Das Rätsel hat genau eine Lösung (geprüft mit solve() aus puzzle.js) und der Logik-Löser braucht nur
// „Einzelplatz“ (hint.single.*) und „Zone liegt in einer Reihe/Spalte“ (hint.zoneInLine.*):
//   single.zone → zoneInLine.row → single.zone → single.col → single.row → single.row
// Zone 0 ist nur das Feld oben links: Dort lernt man den Schirm, an den Nachbarn das ×, an Reihe 1 das Wischen.
//
//   0 2 2 1 1
//   2 2 2 1 1
//   2 2 3 3 3
//   4 4 3 3 3
//   4 4 4 4 3
export const TUTORIAL_PUZZLE = {
  n: 5,
  regions: [0, 2, 2, 1, 1, 2, 2, 2, 1, 1, 2, 2, 3, 3, 3, 4, 4, 3, 3, 3, 4, 4, 4, 4, 3],
  solution: [0, 3, 1, 4, 2],
  colorSeed: 543840039,
  difficulty: 'leicht',
  tutorial: true,
};

// Die vier Schritte. cells: Felder, die leuchten (nur die noch offenen), done: Schritt erledigt?
// Schritt 4 („Jetzt du!“) zeigt auf den Tipp-Knopf und endet mit der nächsten Eingabe.
const NEIGHBOURS = [1, 5, 6];
const ROW = [2, 3, 4];
const STEPS = [
  { key: 'coach.place', cells: () => [0], done: (c) => c[0] === 2, strong: true },
  { key: 'coach.cross', cells: (c) => NEIGHBOURS.filter((i) => c[i] !== 1), done: (c) => NEIGHBOURS.every((i) => c[i] === 1) },
  { key: 'coach.swipe', cells: (c) => ROW.filter((i) => c[i] !== 1), done: (c) => ROW.every((i) => c[i] === 1) },
  { key: 'coach.go', target: '.tool-hint' },
];
export const COACH_STEPS = STEPS.length;

/**
 * Coach-Marks über dem Brett.
 * @param {object} o
 * @param {HTMLElement} o.screen   Spielbildschirm (Bezugsrahmen für die Blase)
 * @param {HTMLElement} o.bubble   die Blase
 * @param {Function} o.t           Übersetzung
 * @param {Function} o.board       () => { cells, cellEls }
 * @param {Function} o.onStepDone  (n) => …, n = 1 … 4
 */
export function createCoach({ screen, bubble, t, board, onStepDone }) {
  let stage = -1;      // aktueller Schritt (0 … 3), -1 = aus
  let shownAt = 0;     // wann Schritt 4 erschienen ist
  let showT = null, goT = null;
  const text = bubble.querySelector('span');

  function clearRings() {
    for (const r of screen.querySelectorAll('.coach-ring')) r.remove();
  }
  // Ringe nur dort, wo sich etwas ändert: vorhandene behalten, damit das Pulsieren nicht neu anfängt
  function setRings(cells, strong) {
    const { cellEls } = board();
    const want = new Set(cells);
    for (const r of screen.querySelectorAll('.coach-ring')) if (!want.has(Number(r.parentElement.dataset.i))) r.remove();
    for (const i of cells) {
      const el = cellEls[i];
      if (!el || el.querySelector('.coach-ring')) continue;
      const ring = document.createElement('i');
      ring.className = 'coach-ring' + (strong ? ' strong' : '');
      el.appendChild(ring);
    }
  }

  // Blase unter (oder über) die Ziele setzen, Pfeil zeigt auf deren Mitte
  function place() {
    if (stage < 0 || !bubble.classList.contains('show')) return;
    const step = STEPS[stage];
    const { cells, cellEls } = board();
    const els = step.target ? [screen.querySelector(step.target)] : (step.cells(cells).length ? step.cells(cells) : [0]).map((i) => cellEls[i]);
    // erst alles messen …
    const sr = screen.getBoundingClientRect();
    const rects = els.filter(Boolean).map((e) => e.getBoundingClientRect());
    if (!rects.length) return;
    const top = Math.min(...rects.map((r) => r.top)) - sr.top, bottom = Math.max(...rects.map((r) => r.bottom)) - sr.top;
    const left = Math.min(...rects.map((r) => r.left)) - sr.left, right = Math.max(...rects.map((r) => r.right)) - sr.left;
    const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
    // … dann schreiben
    const below = !step.target && bottom + bh + 18 < sr.height - 8;
    const cx = (left + right) / 2;
    const x = Math.max(10, Math.min(sr.width - bw - 10, cx - bw / 2));
    const y = below ? bottom + 12 : top - bh - 12;
    bubble.classList.toggle('below', below);
    bubble.style.left = `${x}px`;
    bubble.style.top = `${y}px`;
    bubble.style.setProperty('--ax', `${Math.max(18, Math.min(bw - 18, cx - x))}px`);
  }

  function show() {
    const step = STEPS[stage];
    text.textContent = t(step.key);
    if (step.target) {
      clearRings();
      shownAt = performance.now();
      const hintBtn = screen.querySelector(step.target);
      hintBtn?.classList.add('coach-target');
      clearTimeout(goT);
      goT = setTimeout(() => finishGo(), 9000); // bleibt nicht ewig stehen
    } else setRings(step.cells(board().cells), step.strong);
    const fresh = !bubble.classList.contains('show') || bubble.dataset.stage !== String(stage);
    bubble.dataset.stage = stage;
    bubble.classList.add('show');
    place();
    if (fresh) { bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop'); }
  }

  function finishGo() {
    if (stage !== STEPS.length - 1) return;
    stop();
    onStepDone(STEPS.length);
  }

  // Erledigte Schritte überspringen (auch beim Fortsetzen eines halb gelösten Ersten Flugs)
  function advance(report) {
    const { cells } = board();
    while (stage < STEPS.length - 1 && STEPS[stage].done(cells)) {
      stage++;
      if (report) onStepDone(stage);
    }
  }

  function start(fromStage = 0) {
    stop();
    stage = fromStage;
    advance(false);
    // erst zeigen, wenn Brett und Bildschirm eingeflogen sind (sonst misst place() die Zwischengröße)
    showT = setTimeout(() => { if (stage >= 0) show(); }, 750);
  }

  function update() {
    if (stage < 0) return;
    if (STEPS[stage].target) {
      // „Jetzt du!“ endet mit dem nächsten Zug (nicht mit einem, der im selben Moment schon unterwegs war)
      if (performance.now() - shownAt > 600) finishGo();
      return;
    }
    const before = stage;
    advance(true);
    if (stage !== before || bubble.classList.contains('show')) show();
  }

  function stop() {
    clearTimeout(showT); clearTimeout(goT);
    stage = -1;
    bubble.classList.remove('show', 'pop');
    screen.querySelector('.coach-target')?.classList.remove('coach-target');
    clearRings();
  }

  bubble.addEventListener('click', () => { if (stage >= 0 && STEPS[stage].target) finishGo(); });
  addEventListener('resize', place);

  return {
    start, update, stop, place,
    get active() { return stage >= 0; },
    get stage() { return stage; },
    relabel() { if (stage >= 0 && bubble.classList.contains('show')) { text.textContent = t(STEPS[stage].key); place(); } },
  };
}
