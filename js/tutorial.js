// Erster Flug: festes 5×5-Rätsel, das Zug für Zug geführt gelöst wird.
//
// Das Rätsel hat genau eine Lösung (geprüft mit solve() aus puzzle.js) und der Logik-Löser braucht nur
// „Einzelplatz“ (hint.single.*) und „Zone liegt in einer Reihe/Spalte“ (hint.zoneInLine.*):
//   single.zone → zoneInLine.row → single.zone → single.col → single.row → single.row
//
//   0 2 2 1 1        Lösung (Spalte je Reihe): 0 3 1 4 2
//   2 2 2 1 1
//   2 2 3 3 3        Felder: Reihe r, Spalte c → r * 5 + c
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

// Jeder Zug des ganzen Rätsels mit Begründung. glider: hier kommt ein Schirm hin, x: diese Felder bekommen ×.
// Nur der erklärte Zug ist erlaubt (allow). Welcher Schritt dran ist, folgt allein aus dem Brett:
// der erste, der noch nicht erledigt ist. So passt es auch nach „Zurück“ und beim Fortsetzen.
// Farben werden nie genannt: Sie hängen vom Farbenblind-Modus ab.
const STEPS = [
  { key: 'tut.s1', glider: 0 },                   // Zone oben links hat nur ein Feld
  { key: 'tut.s2', x: [1, 5, 6] },                // Nachbarn
  { key: 'tut.s3', x: [2, 3, 4] },                // Rest der Reihe (Wischen)
  { key: 'tut.s4', x: [10, 15, 20] },             // Rest der Spalte (Wischen)
  { key: 'tut.s5', x: [7] },                      // Zone oben rechts liegt ganz in Reihe 2
  { key: 'tut.s6', glider: 11 },                  // große Zone: nur ein Feld frei
  { key: 'tut.s7', x: [12, 13, 14, 16, 17, 21] }, // Nachbarn, Reihe und Spalte
  { key: 'tut.s8', glider: 22 },                  // mittlere Spalte: nur ein Feld frei
  { key: 'tut.s9', x: [18, 23, 24] },             // Nachbarn und Rest der untersten Reihe
  { key: 'tut.s10', glider: 19 },                 // vierte Reihe: nur ein Feld frei
  { key: 'tut.s11', x: [9] },                     // Spalte besetzt
  { key: 'tut.s12', glider: 8 },                  // letzter Schirm
];
export const COACH_STEPS = STEPS.length;
const done = (s, c) => (s.glider != null ? c[s.glider] === 2 : s.x.every((i) => c[i] === 1));
const targets = (s, c) => (s.glider != null ? [s.glider] : s.x.filter((i) => c[i] !== 1));
const DOUBLE_HINT_MS = 450; // so lange muss ein × auf dem Schirm-Feld liegen, bis „schnell zweimal“ erscheint

/**
 * Geführter Erster Flug über dem Brett.
 * @param {object} o
 * @param {HTMLElement} o.screen   Spielbildschirm (Bezugsrahmen für die Blase)
 * @param {HTMLElement} o.bubble   die Blase (#coach)
 * @param {Function} o.t           Übersetzung
 * @param {Function} o.board       () => { cells, cellEls, boardEl }
 * @param {Function} o.onStepDone  (n) => …, n = 1 … 12, je Schritt einmal, wenn er erstmals erledigt ist
 * @param {Function} o.onNope      () => … (Ton, Vibration bei einem nicht erlaubten Zug)
 */
export function createCoach({ screen, bubble, t, board, onStepDone, onNope }) {
  let stage = -1;      // -1 aus, 0 Begrüßung, 1 … 12 Züge (STEPS[stage - 1])
  let reached = 0;     // höchster schon erledigter Schritt (für die Zählung)
  let showT = null, dblT = null;
  const text = bubble.querySelector('.coach-text');
  const num = bubble.querySelector('.coach-n');
  const step = () => (stage > 0 ? STEPS[stage - 1] : null);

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
      if (!el) continue;
      const old = el.querySelector('.coach-ring');
      if (old) { old.classList.toggle('strong', strong); continue; }
      const ring = document.createElement('i');
      ring.className = 'coach-ring' + (strong ? ' strong' : '');
      el.appendChild(ring);
    }
  }

  // Blase unter (oder über) die Ziele setzen, Pfeil zeigt auf deren Mitte. Begrüßung: mitten aufs Brett.
  function place() {
    if (stage < 0 || !bubble.classList.contains('show')) return;
    const s = step();
    const { cells, cellEls, boardEl } = board();
    const els = s ? targets(s, cells).map((i) => cellEls[i]) : [boardEl];
    // erst alles messen …
    const sr = screen.getBoundingClientRect();
    const rects = els.filter(Boolean).map((e) => e.getBoundingClientRect());
    if (!rects.length) return;
    const top = Math.min(...rects.map((r) => r.top)) - sr.top, bottom = Math.max(...rects.map((r) => r.bottom)) - sr.top;
    const left = Math.min(...rects.map((r) => r.left)) - sr.left, right = Math.max(...rects.map((r) => r.right)) - sr.left;
    const bw = bubble.offsetWidth, bh = bubble.offsetHeight;
    // … dann schreiben
    const cx = (left + right) / 2;
    const x = Math.max(10, Math.min(sr.width - bw - 10, cx - bw / 2));
    let y, below = false;
    if (!s) y = (top + bottom) / 2 - bh / 2;
    else {
      below = bottom + bh + 18 < sr.height - 8;
      y = below ? bottom + 12 : top - bh - 12;
    }
    bubble.classList.toggle('below', below);
    bubble.classList.toggle('center', !s);
    bubble.style.left = `${x}px`;
    bubble.style.top = `${Math.max(8, y)}px`;
    bubble.style.setProperty('--ax', `${Math.max(18, Math.min(bw - 18, cx - x))}px`);
  }

  // Text der Blase: Schirm-Feld trägt ein × (nur einmal getippt) → „schnell zweimal tippen“
  function label() {
    const s = step();
    if (!s) return t('tut.welcome');
    const { cells } = board();
    return s.glider != null && cells[s.glider] === 1 && bubble.dataset.dbl === '1' ? t('tut.double') : t(s.key);
  }

  function show() {
    const s = step();
    text.textContent = label();
    num.textContent = s ? `${stage}/${STEPS.length}` : '';
    bubble.classList.toggle('intro', !s);
    if (s) setRings(targets(s, board().cells), s.glider != null); else clearRings();
    const fresh = !bubble.classList.contains('show') || bubble.dataset.stage !== String(stage);
    bubble.dataset.stage = stage;
    bubble.classList.add('show');
    place();
    if (fresh) { bubble.classList.remove('pop'); void bubble.offsetWidth; bubble.classList.add('pop'); }
  }

  // Schritt aus dem Brett ableiten (erster nicht erledigter Zug)
  function sync(report) {
    if (stage === 0) return;
    const { cells } = board();
    let k = STEPS.findIndex((s) => !done(s, cells));
    if (k < 0) k = STEPS.length - 1; // alles erledigt: das Spiel meldet gleich den Sieg
    stage = k + 1;
    if (report) while (reached < k) onStepDone(++reached);
  }

  function start() {
    stop();
    const { cells } = board();
    reached = Math.max(0, STEPS.findIndex((s) => !done(s, cells)));
    // Leeres Brett: erst die Begrüßung mit den Regeln, sonst gleich weiter, wo man war
    stage = cells.some((v) => v) ? 1 : 0;
    sync(false);
    // erst zeigen, wenn Brett und Bildschirm eingeflogen sind (sonst misst place() die Zwischengröße)
    showT = setTimeout(() => { if (stage >= 0) show(); }, 750);
  }

  // Begrüßung weggetippt: erster Zug
  function begin() {
    if (stage !== 0) return;
    stage = 1;
    sync(false);
    show();
  }

  // Nach jeder Änderung am Brett
  function update() {
    if (stage < 1) return;
    sync(true);
    const s = step();
    clearTimeout(dblT);
    bubble.dataset.dbl = '';
    if (s.glider != null && board().cells[s.glider] === 1) {
      // nur ein Tipp kam an: kurz warten (vielleicht folgt der zweite), dann erklären
      dblT = setTimeout(() => { if (step() === s) { bubble.dataset.dbl = '1'; text.textContent = label(); place(); } }, DOUBLE_HINT_MS);
    }
    show();
  }

  /**
   * Ist dieser Zug gerade erlaubt?
   * kind: 'tap' (einfach tippen: ×), 'glider' (Doppeltippen, langes Drücken), 'paint' (Wischen über ein Feld)
   * quiet: true = kein Hinweis (z. B. das zweite Feld beim Wischen über ein falsches Feld)
   */
  function allow(i, kind, quiet = false) {
    if (stage < 0) return true;
    const s = step();
    const { cells } = board();
    let ok = false;
    if (s && s.glider != null) ok = i === s.glider && (kind === 'glider' || kind === 'tap');
    else if (s) ok = kind !== 'glider' && s.x.includes(i) && cells[i] === 0;
    if (!ok && !quiet) nope();
    return ok;
  }

  // „Nicht hier“: Blase wackelt (silent: ohne Ton, z. B. als Erinnerung nach langer Pause)
  function nope(silent = false) {
    if (stage < 0) return;
    bubble.classList.remove('jig'); void bubble.offsetWidth; bubble.classList.add('jig');
    if (!silent) onNope?.();
  }

  function stop() {
    clearTimeout(showT); clearTimeout(dblT);
    stage = -1;
    bubble.classList.remove('show', 'pop', 'jig', 'intro', 'center');
    bubble.dataset.dbl = '';
    clearRings();
  }

  bubble.addEventListener('animationend', (e) => { if (e.animationName === 'coachJig') bubble.classList.remove('jig'); });
  addEventListener('resize', place);

  return {
    start, begin, update, stop, place, allow, nope,
    get active() { return stage >= 0; },
    get stage() { return stage; },
    relabel() { if (stage >= 0 && bubble.classList.contains('show')) show(); },
  };
}
