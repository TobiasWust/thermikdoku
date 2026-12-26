// Erster Flug: ein winziges 4×4-Rätsel statt Regeltext. Vier Schritte, jeder führt etwas durch einen Handgriff ein:
//   1 Farbzone hat nur ein Feld             → zweimal tippen: erst ×, dann landet der Schirm (Regel „1 pro Farbzone“)
//   2 die Spalte unter dem Schirm ist zu    → × selbst setzen: darüberziehen oder einzeln tippen
//   3 Reihe, Spalte, Nachbarn sind gesperrt → freies Feld finden, zweimal tippen (Regeln „1 pro Reihe und Spalte“, „nicht berühren“)
//   4 zwei Zonen sind noch leer             → allein zu Ende lösen
//
// Tempo zählt nie: Das zweite Tippen darf beliebig spät kommen. Grund (Spieltester, 24.12.2026): Nur 8 von 19 Geräten
// schafften den ersten Schritt des alten Tutorials, der einen Doppeltipp binnen 320 ms verlangte.
// Bis 26.12.2026 genügte im ersten Schritt ein einziges Tippen. Tobias: Das ist falsch, im Spiel braucht jeder Schirm
// zwei; außerdem soll der Erste Flug zeigen, wie man × setzt (Schritt 2).
//
// Das Rätsel hat genau eine Lösung (tests/einstieg.test.mjs). Steht der erste Schirm, folgt jeder weitere aus
// „nur noch ein Feld frei“: Nach Schritt 2 trägt das Spiel die übrigen × selbst ein, der Spieler findet nur die freien Felder.
//
//   2 0 1 1        Lösung (Spalte je Reihe): 1 3 0 2
//   2 2 1 1
//   2 2 3 1        Felder: Reihe r, Spalte c → r * 4 + c
//   2 3 3 3
export const TUTORIAL_PUZZLE = {
  n: 4,
  regions: [2, 0, 1, 1, 2, 2, 1, 1, 2, 2, 3, 1, 2, 3, 3, 3],
  solution: [1, 3, 0, 2],
  colorSeed: 603, // vier Farben mit größtem Abstand
  difficulty: 'leicht',
  tutorial: true,
};
export const INTRO_STEPS = 4;
const FIRST = 1; // Feld des ersten Schirms
const N = TUTORIAL_PUZZLE.n;
/** Felder in der Spalte des ersten Schirms: Hier setzt der Spieler die × selbst (Schritt 2) */
export const OWN_CROSSES = [...Array(N * N).keys()].filter((i) => i % N === FIRST % N && i !== FIRST);

/** Ist das gespeicherte Rätsel das 4×4 von hier? (Bis Dezember 2026 war der Erste Flug ein 5×5 mit 12 Schritten.) */
export const isIntro = (puzzle) => !!puzzle?.tutorial && puzzle.n === N;
export const isSolution = (i) => TUTORIAL_PUZZLE.solution[(i / N) | 0] === i % N;

/** Warum zwei Schirme sich vertragen oder nicht: 'touch', 'row', 'col', 'zone' oder null */
function clash(a, b) {
  const ar = (a / N) | 0, ac = a % N, br = (b / N) | 0, bc = b % N;
  if (Math.abs(ar - br) <= 1 && Math.abs(ac - bc) <= 1) return 'touch';
  if (ar === br) return 'row';
  if (ac === bc) return 'col';
  return TUTORIAL_PUZZLE.regions[a] === TUTORIAL_PUZZLE.regions[b] ? 'zone' : null;
}
/** Steht schon ein Schirm im Weg? Liefert { by, why } oder null */
export function blockedBy(cells, i) {
  for (let g = 0; g < cells.length; g++) if (g !== i && cells[g] === 2) { const why = clash(g, i); if (why) return { by: g, why }; }
  return null;
}
/** Leere Felder, die wegen der stehenden Schirme ein × bekommen */
export const openCrosses = (cells) => [...cells.keys()].filter((i) => cells[i] === 0 && blockedBy(cells, i));

/** Schritt 1 … 4 allein aus dem Brett, 5 = gelöst. So passt er auch beim Fortsetzen. */
export function introStep(cells) {
  if (cells[FIRST] !== 2) return 1;
  const gliders = cells.filter((v) => v === 2).length;
  if (gliders > 1) return gliders === N ? 5 : 4;
  return OWN_CROSSES.some((i) => cells[i] === 0) ? 2 : 3;
}

/**
 * Was ein Zug im Ersten Flug bewirkt. Falsches gibt es nicht, nur eine Antwort darauf.
 * kind: 'tap' (tippen), 'glider' (schnelles zweites Tippen, langes Drücken), 'paint' (Wischen)
 * → { set: 1|2 } setzen, { why, by } Schirm im Weg, { why: 'dead' } lässt eine Reihe leer, null = nichts tun
 */
export function introMove(cells, i, kind) {
  const v = cells[i];
  if (v === 2) return null;
  const block = blockedBy(cells, i);
  if (kind === 'paint') return v === 0 && block ? { set: 1 } : null;
  // Erster Schirm: nur sein Feld reagiert. Alles andere tut noch nichts, die Regeln kennt noch keiner.
  if (introStep(cells) === 1 && i !== FIRST) return null;
  // Überall gleich: erstes Tippen ×, zweites Tippen Schirm, egal wie langsam
  if (v === 1 || kind === 'glider') return isSolution(i) ? { set: 2 } : block || { why: 'dead' };
  return { set: 1 };
}

const HAND_MS = { 1: 500, 2: 1200, 3: 5000, 4: 7000 }; // nach so viel Ruhe zeigt die Hand den Zug (erst selbst finden lassen)
const FILL_MS = 60;                                    // Abstand der von selbst erscheinenden ×

/**
 * Führung über dem Brett: Pilot mit Sprechblase unten, Hand auf dem Brett, Regel-Chips oben.
 * @param {object} o
 * @param {HTMLElement} o.screen  Spielbildschirm, bekommt die Klasse „intro“
 * @param {HTMLElement} o.panel   Pilot und Sprechblase (#coach)
 * @param {HTMLElement} o.hand    zeigende Hand (#coach-hand, liegt in .board-wrap)
 * @param {Function} o.t          Übersetzung
 * @param {Function} o.board      () => { cells, cellEls }
 * @param {Function} o.cross      (i) => … setzt ein × (vom Spiel, nicht vom Spieler)
 * @param {Function} o.onStep     (n) => … Schritt n = 1 … 3 ist geschafft (je Durchgang einmal)
 */
export function createCoach({ screen, panel, hand, t, board, cross, onStep }) {
  let step = 0;           // 0 = aus
  let said = null;        // Text statt des Schritt-Textes (Antwort auf einen Zug)
  let handT = null, saidT = null, showT = null, fillT = [];
  const text = panel.querySelector('.coach-text');
  // Regeln oben: Alle drei erscheinen, sobald der erste Schirm steht. Die × auf dem Brett zeigen zugleich, was sie bedeuten,
  // so braucht die Sprechblase sie nicht aufzuzählen.
  const chips = [...screen.querySelectorAll('.rule-chips .chip')];

  function label() {
    if (said) { text.textContent = t(said); return; }
    text.textContent = t(`tut.s${step}`);
  }
  // Platz für den längsten Text, damit das Brett zwischen den Schritten nicht springt
  function reserve() {
    panel.style.minHeight = '';
    let h = 0;
    for (let k = 1; k <= INTRO_STEPS; k++) { text.textContent = t(`tut.s${k}`); h = Math.max(h, panel.offsetHeight); }
    panel.style.minHeight = `${h}px`;
  }
  function pop() { panel.classList.remove('pop'); void panel.offsetWidth; panel.classList.add('pop'); }

  function say(key, ms = 2600) {
    clearTimeout(saidT);
    if (said !== key) { said = key; label(); pop(); }
    saidT = setTimeout(() => { said = null; if (step) { label(); pop(); } }, ms);
  }
  /** Den Schritt-Text noch einmal anstupsen */
  function again() { unsay(); pop(); }
  function unsay() { clearTimeout(saidT); if (said) { said = null; label(); } }

  /** Richtige Felder, die erst ein × tragen: Ein Tippen fehlt noch */
  const waiting = () => { const { cells } = board(); return [...cells.keys()].filter((i) => cells[i] === 1 && isSolution(i)); };

  // ---------- Hand ----------
  function target() {
    const { cells } = board();
    if (step === 2) return OWN_CROSSES.find((i) => cells[i] === 0);
    return step === 1 ? FIRST : waiting()[0] ?? [...cells.keys()].find((i) => isSolution(i) && cells[i] !== 2);
  }
  function hideHand() { clearTimeout(handT); hand.classList.remove('show'); }
  function planHand(ms = HAND_MS[step]) {
    hideHand();
    handT = setTimeout(showHand, ms);
  }
  function showHand() {
    if (!step || step > INTRO_STEPS) return;
    const { cellEls } = board();
    const a = target();
    if (a == null) return;
    const w = hand.parentElement.getBoundingClientRect();
    const ra = cellEls[a].getBoundingClientRect();
    hand.style.left = `${ra.left - w.left + ra.width * 0.5}px`;
    hand.style.top = `${ra.top - w.top + ra.height * 0.56}px`;
    // Schritt 2: die Hand zieht vom ersten freien Feld der Spalte bis zum letzten (bei nur einem Feld tippt sie)
    const end = OWN_CROSSES.at(-1), drag = step === 2 && a !== end;
    if (drag) hand.style.setProperty('--dy', `${cellEls[end].getBoundingClientRect().top - ra.top}px`);
    hand.classList.toggle('drag', drag);
    hand.classList.toggle('twice', step !== 2 && board().cells[a] !== 1); // zweimal tippen, nach dem × nur noch einmal
    hand.classList.add('show');
  }

  // ---------- Schritte ----------
  function ring() {
    const { cellEls } = board();
    // Danach pulst, was schon einmal richtig angetippt ist: Sonst sieht das eigene × aus wie die gesperrten Felder
    const on = new Set(step === 1 ? [FIRST] : waiting());
    cellEls.forEach((el, i) => {
      const old = el.querySelector('.coach-ring');
      if (on.has(i) && !old) { const r = document.createElement('i'); r.className = 'coach-ring'; el.appendChild(r); }
      if (!on.has(i) && old) old.remove();
    });
    // Schritt 2: die Spalte unter dem Schirm leuchtet. Schritt 3: die ganze zweite Reihe, das freie Feld findet der Spieler selbst
    cellEls.forEach((el, i) => el.classList.toggle('coach-look', step === 2 ? OWN_CROSSES.includes(i) : step === 3 && ((i / N) | 0) === 1));
    screen.classList.toggle('spot', step === 2 || step === 3);
  }
  function learned() {
    chips.forEach((chip) => chip.classList.toggle('known', step > 1));
    panel.querySelectorAll('.coach-dots i').forEach((d, k) => d.classList.toggle('on', k < step - 1));
  }
  // Übrige × von selbst eintragen, sobald der Spieler seine eigenen gesetzt hat (ab Schritt 3), eins nach dem anderen
  function fill(delay) {
    fillT.forEach(clearTimeout); fillT = [];
    openCrosses(board().cells).forEach((i, k) => {
      fillT.push(setTimeout(() => { if (step && board().cells[i] === 0) cross(i); }, delay + k * FILL_MS));
    });
  }

  function apply(next, report) {
    const before = step;
    step = next;
    if (report) for (let k = Math.max(1, before); k < next; k++) onStep(k);
    if (step > INTRO_STEPS) { finish(); return; }
    learned(); ring();
    if (before !== step) { clearTimeout(saidT); said = null; label(); pop(); }
    if (step >= 3) fill(before && before !== step ? 260 : 60);
    planHand();
  }

  function start() {
    stop();
    screen.classList.add('intro');
    learned();
    panel.classList.add('show');
    reserve();
    // erst zeigen, wenn Brett und Bildschirm eingeflogen sind (sonst misst die Hand eine Zwischengröße)
    text.textContent = t(`tut.s${Math.min(INTRO_STEPS, introStep(board().cells))}`);
    step = introStep(board().cells);
    showT = setTimeout(() => apply(step, false), 650);
  }
  /** Nach jeder Änderung am Brett */
  function update() {
    if (!step) return;
    const next = introStep(board().cells);
    if (next !== step) apply(next, true);
    else { ring(); if (step >= 3) fill(260); planHand(); }
  }
  // gelöst: Führung aus, die Ansicht bleibt bis zum Gewinnfenster stehen
  function finish() {
    clearTimers(); hideHand();
    learned(); ring();
    step = 0;
    panel.classList.remove('show');
  }
  function clearTimers() { clearTimeout(handT); clearTimeout(saidT); clearTimeout(showT); fillT.forEach(clearTimeout); fillT = []; }
  function stop() {
    clearTimers(); hideHand();
    step = 0; said = null;
    panel.classList.remove('show', 'pop');
    screen.classList.remove('intro', 'spot');
    for (const r of screen.querySelectorAll('.coach-ring')) r.remove();
    for (const c of screen.querySelectorAll('.coach-look')) c.classList.remove('coach-look');
  }
  addEventListener('resize', () => { if (step) { reserve(); label(); } if (hand.classList.contains('show')) showHand(); });

  return {
    start, update, stop, say, unsay, again, hideHand, planHand,
    get active() { return step > 0; },
    get step() { return step; },
    relabel() { if (step) { reserve(); label(); } },
  };
}
