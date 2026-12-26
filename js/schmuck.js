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
