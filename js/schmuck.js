// Aussehen der Schmuckstücke aus dem Flugbuch (js/rang.js): Farbwelten der Zonen, Funken-Formen und die kleinen
// Bilder dazu. Reine Daten und Zeichenketten ohne Oberfläche, damit tests/rang.test.mjs Kontrast und Abstände prüfen kann.

/**
 * Farbwelten: je 12 Farben für die Zonen (die Expedition braucht 12), im Kreis sortiert. Nachbarn in der Liste dürfen
 * sich ähneln, assignZoneColors (game.js) setzt nebeneinander nur Farben mit Abstand in dieser Liste.
 * Jede Welt hat ihre eigene Farbfamilie (Wunsch 26.12.2026: „sehen alle ziemlich gleich aus“) und, siehe LOOKS, ein Muster.
 * Helle Welten: Jede Farbe ist so hell, dass die Tinte (#2b3a55) auch mit dem Nachtschleier (12 %) mindestens 4,5:1 hat.
 * Dunkle Welt (Nordlicht): Jede Farbe ist so dunkel, dass Weiß mindestens 4,5:1 hat; Linien und Kreuze sind dort hell.
 * „bonbon“ ist die gewohnte Palette und gehört jedem. Die Listen hat ein Suchlauf nahe am gezeigten Entwurf gerechnet;
 * wer eine Farbe ändert, lässt tests/rang.test.mjs laufen (Lesbarkeit und Abstände).
 */
export const PALETTES = {
  bonbon: ['#ffcf9f', '#fff08c', '#cdf59a', '#9ff0c4', '#9fe9f5', '#a9c6ff', '#cdb8ff', '#f5b8f0', '#ffb3c1', '#ffa894', '#e9cfae', '#d8d3c8'],
  sorbet: ['#ffa294', '#ffa85c', '#ffd23d', '#e0f04c', '#91e774', '#63e3a3', '#4ce6e0', '#6ad0fb', '#a3baff', '#ccaffd', '#f79cef', '#ff9ec2'],
  // Meerfarben und Sand
  lagune: ['#87cdfd', '#fcf0bf', '#45d1cd', '#81ebfc', '#97de87', '#cfd7de', '#f0f9fd', '#c0fde2', '#69e7b9', '#fdbb9e', '#c2bbfc', '#8bbcfd'],
  // warme Laubfarben
  herbst: ['#fef6d1', '#ffa7ac', '#fbbbce', '#ddabd9', '#9ad193', '#ffb262', '#faa580', '#fce079', '#cddc7a', '#fdc13d', '#e4bd9b', '#e2dbca'],
  // Senf, Orange, Petrol
  retro: ['#f2c43d', '#fca59b', '#f8abb7', '#aac766', '#83c9e0', '#57cdd2', '#84e5d5', '#fbaa72', '#e0b999', '#f5d9ae', '#f3edd4', '#d3d1ca'],
  // dunkles Brett: tiefe Grün-, Blau- und Violett-Töne
  nordlicht: ['#1b8141', '#0e7656', '#137271', '#16433e', '#ab3a8c', '#70217c', '#6641b4', '#2b4060', '#00587f', '#2d347c', '#034ea1', '#597517'],
  // Rosa, Flieder, Hellblau
  zuckerwatte: ['#fbced7', '#feeff7', '#b8f0e6', '#b0dcfc', '#7fd6f7', '#f8a4ca', '#f8adeb', '#e7c4fd', '#c1b3f8', '#90bbfc', '#faf2b8', '#f9cbb8'],
  // kräftige Farben einmal rundherum
  regenbogen: ['#fea199', '#feb07a', '#ffd16a', '#faee40', '#9bf461', '#4aefa7', '#49e9e0', '#48d7fe', '#80befe', '#adb4ff', '#d9a4ff', '#ff9bd4'],
};

/**
 * Muster: kleine weiße Zeichnung, die sich in jedem Feld wiederholt. box = Maße der Kachel, size = Anteil am Feld
 * (so passen die Kacheln an jeder Feldkante nahtlos aneinander), draw(c) = Inhalt in der Farbe c.
 */
export const PATTERNS = {
  wellen: { box: [24, 12], size: [50, 25], draw: (c) => `<path d="M-12 8q6-6 12 0t12 0 12 0 12 0" fill="none" stroke="${c}" stroke-width="2.3" stroke-linecap="round"/>` },
  blaetter: { box: [23, 23], size: [50, 50], draw: (c) => `<path d="M3 9c0-4 3-6.500 7-6.500 0 4-3 6.500-7 6.500ZM14 21c0-4 3-6.500 7-6.500 0 4-3 6.500-7 6.500Z" fill="${c}"/>` },
  punkte: { box: [24, 24], size: [33.333, 33.333], draw: (c) => `<circle cx="6" cy="6" r="4" fill="${c}"/><circle cx="18" cy="18" r="4" fill="${c}"/>` },
  streifen: { box: [24, 24], size: [33.333, 33.333], draw: (c) => `<path d="M-6 6 6-6M-2 26 26-2M18 30 30 18" fill="none" stroke="${c}" stroke-width="6.600"/>` },
  glanz: { box: [24, 24], size: [100, 100], draw: (c) => `<path d="M-2 26 26-2" fill="none" stroke="${c}" stroke-width="4.700"/><path d="M7.600 26 26 7.600M-2 11.600 11.600-2" fill="none" stroke="${c}" stroke-width="1.600"/>` },
  sterne: { box: [23, 23], size: [50, 50], draw: (c) => `<path d="M6 2.500c.300 2.200 1.300 3.200 3.500 3.500-2.200.300-3.200 1.300-3.500 3.500-.300-2.200-1.300-3.200-3.500-3.500 2.200-.300 3.200-1.300 3.500-3.500Z" fill="${c}"/><circle cx="17" cy="16" r="1.300" fill="${c}"/><circle cx="14" cy="5" r=".8" fill="${c}"/>` },
};
/** Was eine Farbwelt außer den Farben mitbringt: Muster, dessen Deckkraft, dunkles Brett. Bonbon und Sorbet bleiben glatt. */
export const LOOKS = {
  lagune: { pattern: 'wellen', alpha: 0.38 },
  herbst: { pattern: 'blaetter', alpha: 0.36 },
  zuckerwatte: { pattern: 'punkte', alpha: 0.5 },
  retro: { pattern: 'streifen', alpha: 0.26 },
  regenbogen: { pattern: 'glanz', alpha: 0.3 },
  nordlicht: { pattern: 'sterne', alpha: 0.4, dark: true },
};
/** Zu welcher Farbwelt gehört diese Zonenfarbe? So trägt auch ein gespeichertes Rätsel das Muster seiner Welt. */
export const worldOf = (color) => Object.keys(PALETTES).find((k) => PALETTES[k].includes(color)) || null;
/** Das Muster einer Welt als Hintergrund-Ebene für ein Feld (CSS), oder 'none' */
export function patternLayer(world) {
  const look = LOOKS[world], pat = look && PATTERNS[look.pattern];
  if (!pat) return 'none';
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${pat.box[0]} ${pat.box[1]}">${pat.draw(`rgba(255,255,255,${look.alpha})`)}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 0 0 / ${pat.size[0]}% ${pat.size[1]}%`;
}

// Blüte: fünf runde Blätter um die Mitte, als ein Pfad (die Umrisslinie liegt unter der Füllung, siehe paint-order)
const r2 = (v) => Math.round(v * 100) / 100;
function petal(k) {
  const a = -Math.PI / 2 + (k * 2 * Math.PI) / 5, r = 4.7, x = 12 + Math.cos(a) * 5.4, y = 12 + Math.sin(a) * 5.4;
  return `M${r2(x - r)} ${r2(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
}
/** Formen der Funken (viewBox 0 0 24 24) */
export const SHAPES = {
  funken: 'M12 1.5c.9 5.4 3.1 7.6 10.5 10.5-7.4 2.9-9.6 5.1-10.5 10.5C11.1 17.1 8.9 14.9 1.5 12 8.9 9.1 11.1 6.9 12 1.5Z',
  sterne: 'm12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9Z',
  herzen: 'M12 21C5.5 16.2 2.2 12.6 2.2 8.6 2.2 5.6 4.5 3.4 7.3 3.4c1.9 0 3.6 1 4.7 2.7 1.1-1.7 2.8-2.7 4.7-2.7 2.8 0 5.1 2.2 5.1 5.2 0 4-3.3 7.6-9.8 12.4Z',
  blueten: [0, 1, 2, 3, 4].map(petal).join(''),
};
/** Funken-Arten: Form und Farben. „funken“ ist das Gewohnte. */
export const SPARKS = {
  funken: ['#ffd23f', '#ff8fc7', '#7ce0ff', '#a6f08a', '#ffffff', '#c9a6ff'],
  sterne: ['#ffd23f', '#fff3a8', '#ffffff', '#ffb84d', '#ffe37a', '#fffbe6'],
  herzen: ['#ff5a7a', '#ff8fc7', '#ffb3c1', '#ffffff', '#ff4d6d', '#ffc2d6'],
  blueten: ['#ff8fc7', '#ffffff', '#ffd23f', '#c9a6ff', '#a6f08a', '#7ce0ff'],
};

/** Himmel fürs Bildchen: oben, unten, Gestirn */
const SKY_LOOK = {
  tag: ['#6cc3f7', '#d6f0ff', '#ffd23f'],
  nacht: ['#141c3a', '#3e4c8a', '#fff4c2'],
  morgen: ['#9fc7f2', '#ffe9c7', '#ffc83f'],
  abend: ['#6f6fc4', '#ffc98a', '#ffa43f'],
};

const INK = '#2b3a55';
const frame = (inner, bg = '#fff') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><clipPath id="c"><rect x="4" y="4" width="56" height="56" rx="15"/></clipPath></defs>`
  + `<rect x="4" y="4" width="56" height="56" rx="15" fill="${bg}"/><g clip-path="url(#c)">${inner}</g>`
  + `<rect x="4" y="4" width="56" height="56" rx="15" fill="none" stroke="${INK}" stroke-width="4"/></svg>`;
const shape = (kind, x, y, size, fill, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${size / 24}) translate(-12 -12)"><path d="${SHAPES[kind]}" fill="${fill}" stroke="${INK}" stroke-width="${(5.2 * 24) / size}" stroke-linejoin="round" paint-order="stroke"/></g>`;

/** Bildchen (SVG als Text) zu einem Schmuckstück: 'pal:…', 'sky:…', 'fx:…' */
// ---------- Kreuz-Zeichen (x) ----------
// Inhalt des Symbols #i-x (viewBox 0 0 24 24) und wie groß es im Feld steht (Prozent der Feldbreite).
// currentColor ist die Tinte (im dunklen Brett weiß); --xf füllt helle Formen (im dunklen Brett dunkel), --xc färbt das Leucht-Kreuz.
// „leucht“ ist das Kreuz vom 8.12.2026 (dicker, weißer Schein, Glanz), das am 19.12. dem schlichten wich: jetzt zum Aussuchen.
export const MARKS = {
  kreuz: { size: 40, svg: '<path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/>' },
  leucht: { size: 52, svg: '<g fill="none" stroke-linecap="round"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="#fff" stroke-opacity=".35" stroke-width="10.5"/><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="#fff" stroke-opacity=".7" stroke-width="7.6"/><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" style="stroke:var(--xc,#3b4d72)" stroke-width="5.2"/><path d="M7 6.2l3.6 3.6M17 6.2l-1.4 1.4" stroke="#8fa6d4" stroke-width="1.5"/></g>' },
  wolke: { size: 56, svg: '<g transform="translate(11.3 13.2) scale(.38)"><g fill="currentColor"><circle cx="-13" cy="4" r="15"/><circle cx="3" cy="-7" r="18"/><circle cx="18" cy="5" r="13.5"/><rect x="-24" y="2" width="52" height="17" rx="8.5"/></g><g style="fill:var(--xf,#fff)"><circle cx="-13" cy="4" r="10.5"/><circle cx="3" cy="-7" r="13.5"/><circle cx="18" cy="5" r="9"/><rect x="-19.5" y="5" width="43" height="9.5" rx="4.7"/></g></g>' },
  feder: { size: 54, svg: '<g transform="translate(13 11) rotate(35) scale(.38)" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M0-27C15-15 15 9 0 22C-15 9-15-15 0-27Z" style="fill:var(--xf,#fff)" stroke-width="4.5"/><path d="M0-17V31" stroke-width="4" fill="none"/><path d="M0-5 8-11M0 5 9-1M0-5-8-11M0 5-9-1" stroke-width="3" fill="none"/></g>' },
  pfote: { size: 50, svg: '<g transform="translate(12 12.6) scale(.44)" fill="currentColor"><ellipse cx="0" cy="9" rx="15" ry="12"/><circle cx="-18" cy="-5" r="6.8"/><circle cx="-6.5" cy="-16" r="7.3"/><circle cx="6.5" cy="-16" r="7.3"/><circle cx="18" cy="-5" r="6.8"/></g>' },
  punkt: { size: 40, svg: '<circle cx="12" cy="12" r="6.8" fill="currentColor"/><circle cx="9.7" cy="9.7" r="1.9" fill="#fff" opacity=".55"/>' },
};

// ---------- Landschaft (land) ----------
// Inhalt des SVG .hills (viewBox 0 0 400 120). Farben und Formen ohne Strich: Den Tintenstrich gibt das SVG vor
// (im Spiel 3 px, im Bildchen passend zur Größe). fit: 'none' streckt wie die gewohnten Hügel, die neuen Landschaften
// werden unverzerrt beschnitten ('xMidYMax slice'), damit Bäume und Boote ihre Form behalten: Wichtiges liegt bei x 70 bis 330.
// Oberste Elemente sind einzelne Formen oder Gruppen (die Tageszeit färbt jedes oberste Element, css .hills > *).
// view: Ausschnitt für das Bildchen im Flugbuch [x, y, Kante].
const HILL = ['M-10 130V62Q30 30 70 52T150 40T240 56T330 36T410 50V130Z', 'M-10 130V84Q40 60 90 80T190 74T290 86T410 72V130Z', 'M-10 130V104Q60 90 120 102T250 98T410 100V130Z'];
const hills = (a, b, c, between = '', between2 = '') => `<path d="${HILL[0]}" fill="${a}"/>${between}<path d="${HILL[1]}" fill="${b}"/>${between2}<path d="${HILL[2]}" fill="${c}"/>`;
const tree = (x, y, r, to, c) => `<path d="M${x} ${y}V${to}" fill="none"/><circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
export const LANDS = {
  huegel: { fit: 'none', view: [100, 14, 116], svg: hills('#9fd8b0', '#7cc993', '#5fb87c') },
  schnee: { fit: 'xMidYMax slice', view: [70, 10, 120], svg:
    '<path d="M-10 130V70L40 34L75 62L130 18L185 66L230 40L275 70L320 28L365 62L410 44V130Z" fill="#b3c6e6"/>'
    + '<path d="M130 18L144 30.2L137 28L130 35L123 27L116 29.2ZM40 34L50 42L44 40.5L40 46L35 40L30 41.2ZM230 40L241 47.3L235 46L230 52L225 45.5L219 46.4ZM320 28L332 37.1L326 36L320 43L314 35.5L308 39.2Z" fill="#fff"/>'
    + '<g fill="#4f9a78"><path d="M120 56L131 74H125L134 92H106L115 74H109Z"/><path d="M95 60L103 74H99L106 88H84L91 74H87Z"/><path d="M262 40L272 56H267L275 74H249L257 56H252Z"/></g>'
    + `<path d="${HILL[1]}" fill="#dfeaf8"/><path d="${HILL[2]}" fill="#fff"/>` },
  kueste: { fit: 'xMidYMax slice', view: [78, 22, 108], svg:
    '<path d="M-10 130V66H410V130Z" fill="#7fd0ee"/>'
    + '<path d="M196 82q6-5 12 0t12 0M262 90q6-5 12 0t12 0M150 76q5-4 10 0t10 0M300 78q5-4 10 0t10 0" fill="none" stroke="#fff" stroke-linecap="round"/>'
    + '<g><path d="M158 70h30l-6 9h-18z" fill="#ff8a7a"/><path d="M173 70V48l15 20z" fill="#fff"/></g>'
    + '<path d="M-10 130V96Q60 78 130 100T290 108T410 96V130Z" fill="#ffe2a6"/>'
    + '<g><path d="M106 100Q112 78 104 60L111 59Q120 79 116 100Z" fill="#c98b54"/><path d="M108 60q-20-10-30 6q16-6 30-6ZM108 60q20-12 32 4q-16-8-32-4ZM108 60q-8-22-25-17q16 3 25 17ZM108 60q10-22 27-15q-16 2-27 15Z" fill="#6cc38a"/></g>' },
  wueste: { fit: 'xMidYMax slice', view: [176, 14, 116], svg: hills('#f8d49a', '#f2bb72', '#e9a253',
    '<g fill="#6cc38a"><path d="M229 62h-8a4 4 0 0 1-4-4v-9a4 4 0 0 1 8 0v5h4ZM243 56h8a4 4 0 0 0 4-4v-7a4 4 0 0 0-8 0v3h-4Z"/><path d="M229 76V44a7 7 0 0 1 14 0V76Z"/></g>',
    '<g fill="#6cc38a"><path d="M125 92h6a3 3 0 0 0 3-3v-6a3 3 0 0 0-6 0v3h-3Z"/><path d="M115 104V80a5 5 0 0 1 10 0V104Z"/></g>') },
  herbst: { fit: 'xMidYMax slice', view: [160, 14, 116], svg: hills('#f9cf7c', '#f09a4f', '#d9673f',
    `<g>${tree(60, 56, 11, 78, '#e8563a')}${tree(225, 46, 12, 70, '#ffd34d')}${tree(262, 54, 9, 76, '#e8563a')}${tree(170, 66, 9, 90, '#f08a2e')}${tree(330, 78, 11, 104, '#ffd34d')}</g>`,
    `<g>${tree(120, 84, 10, 106, '#ffd34d')}${tree(290, 82, 9, 104, '#f08a2e')}</g>`) },
};

// ---------- Gäste am Himmel (gast) ----------
// Inhalt von #guests: ein paar Elemente, die nur mit transform wandern (css .guest). art: die Zeichnung fürs Bildchen.
const svgTag = (box, inner) => `<svg viewBox="${box}">${inner}</svg>`;
const BALLOON = (c1, c2) => `<path d="M-8 28-6 35M8 28 6 35" stroke="#2b3a55" stroke-width="2.5"/><path d="M0-28a24 24 0 0 1 24 24c0 14-12 22-16 32h-16c-4-10-16-18-16-32a24 24 0 0 1 24-24Z" fill="${c1}" stroke="#2b3a55" stroke-width="3.5" stroke-linejoin="round"/><path d="M0-28c-11 8-11 44-5 56h10c6-12 6-48-5-56Z" fill="${c2}" stroke="#2b3a55" stroke-width="2.5" stroke-linejoin="round"/><rect x="-7" y="35" width="14" height="10" rx="2.5" fill="#c98b54" stroke="#2b3a55" stroke-width="3"/>`;
const BIRD = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M-15 2q7-13 15-1q8-12 15 1" stroke="#2b3a55" stroke-width="${r2(4 / s)}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const FLOCK = BIRD(22, 30, 1.1) + BIRD(62, 50, 1) + BIRD(58, 12, .8) + BIRD(102, 32, .75) + BIRD(98, 68, .9);
const KITE = (c1, c2, c3) => `<path d="M0 30q-12 12 0 24t0 24" stroke="#2b3a55" stroke-width="3" fill="none" stroke-linecap="round"/><g fill="${c3}" stroke="#2b3a55" stroke-width="2" stroke-linejoin="round"><path d="M-6 42l-9-5v10zM-6 42l9-5v10z"/><path d="M6 66l-9-5v10zM6 66l9-5v10z"/></g><path d="M0-26 18 0 0 30-18 0Z" fill="${c2}"/><path d="M0-26-18 0 0 30Z" fill="${c1}"/><path d="M0-26 18 0 0 30-18 0ZM0-26V30M-18 0H18" fill="none" stroke="#2b3a55" stroke-width="3" stroke-linejoin="round"/>`;
const ARMS = [0, 60, 120].map((a) => `<path transform="rotate(${a})" d="M0-11V11M-4-7 0-3 4-7M-4 7 0 3 4 7"/>`).join('');
const FLAKE = `<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#2b3a55" stroke-width="6">${ARMS}</g><g stroke="#fff" stroke-width="2.6">${ARMS}</g></g>`;
const B1 = svgTag('-28 -32 56 82', BALLOON('#ff8a7a', '#ffd34d')), B2 = svgTag('-28 -32 56 82', BALLOON('#8fc7ff', '#fff'));
const K1 = svgTag('-24 -30 48 112', KITE('#ff8a7a', '#ffd34d', '#8fc7ff')), K2 = svgTag('-24 -30 48 112', KITE('#8fc7ff', '#c9b6ff', '#ffd34d'));
const FL = svgTag('-15 -15 30 30', FLAKE);
// Schneeflocken: Stelle (--x), Größe (--s), Dauer (--t) und Versatz (--d) fest verteilt, damit es bei jedem Start gleich ruhig aussieht
const SNOW = [[4, 22, 19, 0], [16, 14, 27, -8], [27, 26, 16, -3], [38, 16, 24, -15], [49, 20, 21, -11], [60, 13, 29, -20], [70, 24, 17, -6], [81, 17, 23, -13], [91, 21, 20, -17], [55, 11, 31, -25]]
  .map(([x, s, t, d]) => `<div class="guest f" style="--x:${x}%;--s:${s}px;--t:${t}s;--d:${d}s">${FL}</div>`).join('');
export const GUESTS = {
  keine: { html: '', art: '' },
  ballons: { html: `<div class="guest b1">${B1}</div><div class="guest b2">${B2}</div>`,
    art: `<g transform="translate(24 30) scale(.62)">${BALLOON('#ff8a7a', '#ffd34d')}</g><g transform="translate(47 22) scale(.38)">${BALLOON('#8fc7ff', '#fff')}</g>` },
  voegel: { html: `<div class="guest v1">${svgTag('0 0 124 84', FLOCK)}</div><div class="guest v2">${svgTag('0 0 124 84', FLOCK)}</div>`,
    art: `<g transform="translate(4 6) scale(.46)">${FLOCK}</g>` },
  drachen: { html: `<div class="guest d1">${K1}</div><div class="guest d2">${K2}</div>`,
    art: `<g transform="translate(25 22) rotate(22) scale(.6)">${KITE('#ff8a7a', '#ffd34d', '#8fc7ff')}</g><g transform="translate(47 20) rotate(-16) scale(.4)">${KITE('#8fc7ff', '#c9b6ff', '#ffd34d')}</g>` },
  flocken: { html: SNOW,
    art: [[20, 20, 1.1], [44, 16, .8], [34, 38, 1], [52, 40, .7], [14, 44, .7]].map(([x, y, k]) => `<g transform="translate(${x} ${y}) scale(${k})">${FLAKE}</g>`).join('') },
};

export function icon(id) {
  const [kind, name] = id.split(':');
  if (kind === 'pal') {
    // kleines Brett: neun Felder aus der Palette, mit Zonenlinien und dem Muster der Welt
    const key = PALETTES[name] ? name : 'bonbon', p = PALETTES[key], pick = [0, 4, 8, 6, 10, 2, 3, 7, 11];
    const look = LOOKS[key], pat = look && PATTERNS[look.pattern], f = 18.67;
    const cells = pick.map((k, i) => `<rect x="${4 + (i % 3) * f}" y="${4 + ((i / 3) | 0) * f}" width="19" height="19" fill="${p[k]}"/>`).join('');
    const over = pat ? `<defs><pattern id="p" x="4" y="4" width="${r2(f * pat.size[0] / 100)}" height="${r2(f * pat.size[1] / 100)}" patternUnits="userSpaceOnUse" viewBox="0 0 ${pat.box[0]} ${pat.box[1]}">${pat.draw(`rgba(255,255,255,${Math.min(1, look.alpha + 0.15)})`)}</pattern></defs><rect x="4" y="4" width="56" height="56" fill="url(#p)"/>` : '';
    return frame(`${cells}${over}<path d="M22.67 4v56M41.33 4v56M4 22.67h56M4 41.33h56" stroke="${look?.dark ? '#e6f1ff' : INK}" stroke-width="2.6"/>`);
  }
  if (kind === 'sky') {
    const sky = (n, x = 0) => { const [a, b] = SKY_LOOK[n]; return `<linearGradient id="g${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`; };
    const hill = `<path d="M0 50q14-12 30-3t34-6v23H0Z" fill="#7fce8f" stroke="${INK}" stroke-width="2.6"/>`;
    if (name === 'auto') {
      // halb Tag, halb Nacht: Der Himmel folgt der Uhr
      return frame(`<defs>${sky('tag')}${sky('nacht')}</defs><rect width="64" height="64" fill="url(#gtag)"/><path d="M64 0v64H0Z" fill="url(#gnacht)"/>`
        + `<circle cx="20" cy="20" r="8" fill="${SKY_LOOK.tag[2]}" stroke="${INK}" stroke-width="2.6"/><path d="M50 30a8 8 0 1 0 0 14 9 9 0 0 1 0-14Z" fill="${SKY_LOOK.nacht[2]}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>${hill}`);
    }
    const [, , orb] = SKY_LOOK[name] || SKY_LOOK.tag;
    const body = name === 'nacht'
      ? `<path d="M40 14a11 11 0 1 0 0 20 13 13 0 0 1 0-20Z" fill="${orb}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/><circle cx="16" cy="16" r="1.8" fill="#fff"/><circle cx="24" cy="30" r="1.4" fill="#fff"/><circle cx="50" cy="40" r="1.6" fill="#fff"/>`
      : `<circle cx="${name === 'morgen' ? 20 : 44}" cy="${name === 'tag' ? 20 : 34}" r="10" fill="${orb}" stroke="${INK}" stroke-width="2.6"/>`;
    return frame(`<defs>${sky(name)}</defs><rect width="64" height="64" fill="url(#g${name})"/>${body}${hill}`);
  }
  if (kind === 'fx') {
    const c = SPARKS[name] || SPARKS.funken, k = SHAPES[name] ? name : 'funken';
    return frame(shape(k, 24, 26, 30, c[0], -10) + shape(k, 44, 42, 20, c[1], 14) + shape(k, 46, 17, 13, c[2], 0), '#eef4ff');
  }
  if (kind === 'x') {
    // das Zeichen groß auf einem Feld in Bonbon-Farbe
    const m = MARKS[name] || MARKS.kreuz, w = r2(m.size * 0.92);
    return frame(`<svg x="${r2(32 - w / 2)}" y="${r2(32 - w / 2)}" width="${w}" height="${w}" viewBox="0 0 24 24" style="color:${INK}">${m.svg}</svg>`, '#ffd9e2');
  }
  if (kind === 'land') {
    const l = LANDS[name] || LANDS.huegel, [x, y, w] = l.view;
    return frame(`<defs><linearGradient id="gl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY_LOOK.tag[0]}"/><stop offset="1" stop-color="${SKY_LOOK.tag[1]}"/></linearGradient></defs><rect width="64" height="64" fill="url(#gl)"/>`
      + `<svg x="4" y="4" width="56" height="56" viewBox="${x} ${y} ${w} ${w}" stroke="${INK}" stroke-width="${r2(2.6 * w / 56)}" stroke-linejoin="round">${l.svg}</svg>`);
  }
  if (kind === 'gast') {
    const g = GUESTS[name] || GUESTS.keine, cold = name === 'flocken';
    const cloud = `<g transform="translate(32 28) scale(.5)"><g fill="${INK}"><circle cx="-13" cy="4" r="15"/><circle cx="3" cy="-7" r="18"/><circle cx="18" cy="5" r="13.5"/><rect x="-24" y="2" width="52" height="17" rx="8.5"/></g><g fill="#fff"><circle cx="-13" cy="4" r="10.5"/><circle cx="3" cy="-7" r="13.5"/><circle cx="18" cy="5" r="9"/><rect x="-19.5" y="5" width="43" height="9.5" rx="4.7"/></g></g>`;
    return frame(`<defs><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${cold ? '#9fc4ea' : SKY_LOOK.tag[0]}"/><stop offset="1" stop-color="${cold ? '#dcebfa' : SKY_LOOK.tag[1]}"/></linearGradient></defs><rect width="64" height="64" fill="url(#gg)"/>`
      + `${g.art || cloud}<path d="M0 54q14-8 30-3t34-4v17H0Z" fill="${cold ? '#fff' : '#7fce8f'}" stroke="${INK}" stroke-width="2.6"/>`);
  }
  return frame('');
}
/** Dasselbe als Adresse für <img src> */
export const iconUrl = (id) => `data:image/svg+xml,${encodeURIComponent(icon(id))}`;
/** Mehrere Bildchen nebeneinander als ein Bild (die Truhe zeigt alle Schmuckstücke eines Aufstiegs auf einmal) */
export function iconsUrl(ids) {
  if (ids.length === 1) return iconUrl(ids[0]);
  const gap = 8, w = ids.length * 64 + (ids.length - 1) * gap;
  // jedes Bildchen bekommt eigene Namen für Ausschnitt, Verlauf und Muster, sonst träfen sie sich in einem Dokument
  const parts = ids.map((id, k) => icon(id).replaceAll('id="', `id="k${k}`).replaceAll('url(#', `url(#k${k}`).replace('<svg ', `<svg x="${k * (64 + gap)}" width="64" height="64" `));
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 64">${parts.join('')}</svg>`)}`;
}
