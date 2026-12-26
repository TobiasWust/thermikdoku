// Aussehen der Schmuckstücke aus dem Flugbuch (js/rang.js): Farbwelten der Zonen, Funken-Formen und die kleinen
// Bilder dazu. Reine Daten und Zeichenketten ohne Oberfläche, damit tests/rang.test.mjs Kontrast und Abstände prüfen kann.

/**
 * Farbwelten: je 12 Farben für die Zonen (die Expedition braucht 12), im Kreis sortiert. Nachbarn in der Liste sind sich
 * ähnlich, assignZoneColors (game.js) setzt nebeneinander nur Farben mit Abstand in dieser Liste.
 * Jede Farbe ist so hell, dass die Tinte (#2b3a55) auch mit dem Nachtschleier (12 %) mindestens 4,5:1 hat.
 * „bonbon“ ist die gewohnte Palette und gehört jedem.
 */
export const PALETTES = {
  bonbon: ['#ffcf9f', '#fff08c', '#cdf59a', '#9ff0c4', '#9fe9f5', '#a9c6ff', '#cdb8ff', '#f5b8f0', '#ffb3c1', '#ffa894', '#e9cfae', '#d8d3c8'],
  sorbet: ['#ffa294', '#ffa85c', '#ffd23d', '#e0f04c', '#91e774', '#63e3a3', '#4ce6e0', '#6ad0fb', '#a3baff', '#ccaffd', '#f79cef', '#ff9ec2'],
  herbst: ['#f6eac1', '#f1cb7e', '#f9b376', '#f9a88b', '#efa9a4', '#e3abb9', '#d9a9d6', '#bdb5e0', '#a6c4c9', '#a4ccaa', '#b8cf81', '#e5dd6c'],
  lagune: ['#f5e4b8', '#f7c3a1', '#f7a59c', '#f3bad1', '#dabeef', '#afb9f8', '#81c1f8', '#5ed1e8', '#59cfbf', '#95e4bf', '#ade6a8', '#bede7c'],
  retro: ['#efdebe', '#f0bf4c', '#f4aa71', '#f0aa98', '#e7acb6', '#d8b6cd', '#c0bade', '#97bfd3', '#6fc8c5', '#9cc9ab', '#a9c87e', '#dddda6'],
  nordlicht: ['#47f5bb', '#84f5aa', '#aef17e', '#ecf76e', '#ffee99', '#ffadd6', '#fa9efa', '#ddadff', '#b9b3ff', '#8fbeff', '#52dcff', '#2feee1'],
  zuckerwatte: ['#ffc2cc', '#fa9ec4', '#f7b6e7', '#e9c1f6', '#ccbdfa', '#afc3fd', '#9edbfa', '#a2ebeb', '#b8ead1', '#e5efb3', '#fdedaf', '#fdd0af'],
  regenbogen: ['#fda1a1', '#ffa570', '#ffbe3d', '#ffeb33', '#b4eb47', '#68df71', '#3be3b9', '#34dbf4', '#7ac1ff', '#adb4ff', '#d4aafd', '#fa9ee3'],
};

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
    // kleines Brett: neun Felder aus der Palette, mit Zonenlinien
    const p = PALETTES[name] || PALETTES.bonbon, pick = [0, 4, 8, 6, 10, 2, 3, 7, 11];
    const cells = pick.map((k, i) => `<rect x="${4 + (i % 3) * 18.67}" y="${4 + ((i / 3) | 0) * 18.67}" width="19" height="19" fill="${p[k]}"/>`).join('');
    return frame(`${cells}<path d="M22.67 4v56M41.33 4v56M4 22.67h56M4 41.33h56" stroke="${INK}" stroke-width="2.6"/>`);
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
