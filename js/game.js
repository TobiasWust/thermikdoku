// Thermikdoku: Spielablauf, Brett, Tipps, Punkte und Ränge.
// Footer, Einstellungen, Sprache, Rechtliches, Installieren, Audio und Speicher kommen aus dem Kit.
import Kit from '../kit/kit.js';
import { generateForDifficulty, generateStorm, generateFirstFlight, DIFFICULTIES, mulberry32, shuffle, createLogicState, placeIn, nextLogicStep } from './puzzle.js';
import { SONG, SOUNDS, setMusic } from './audio.js';
import { t, tp, onLang, fmtNum, fmtList } from './i18n.js';
import { TUTORIAL_PUZZLE, isIntro, isSolution, introMove, createCoach } from './tutorial.js';
import { PILOTS, HUMAN, pilotSrc, cleanCrew, joined, nextPilot, draw, lineup } from './crew.js';
import { arrivalFrom, linkFor, shareReady } from './post.js';
import { APPLE_ID, isIOS, maybeShowAppStoreHint, hideAppStoreHint } from './appstore.js';
import { rankAt, rankXp, UNLOCK_RANK, ITEMS, KINDS, BASE, GIFT, isChest, rewards, cleanRang, owns, using, pool, fill, grant, openChest, thank } from './rang.js';
import { PALETTES, SHAPES, SPARKS, MARKS, LANDS, GUESTS, iconUrl, iconsUrl, worldOf, patternLayer } from './schmuck.js';

// ---------- Alter Spielstand ----------
// Bis zum Umstieg aufs Kit lag alles (auch die Einstellungen) unter „thermikdoku.v2“. Einmalig übernehmen,
// und zwar vor Kit.init, damit das Kit die Einstellungen gleich richtig anzeigt: Fortschritt nach
// „thermikdoku:save“ (Kit.store), Einstellungen nach „thermikdoku:settings“. Der alte Eintrag bleibt liegen.
(function migrateOldSave() {
  try {
    const ls = localStorage;
    if (ls.getItem('thermikdoku:save') != null) return;
    const old = JSON.parse(ls.getItem('thermikdoku.v2') || 'null');
    if (!old) return;
    const { settings: s = {}, ...progress } = old;
    ls.setItem('thermikdoku:save', JSON.stringify(progress));
    ls.setItem('thermikdoku:settings', JSON.stringify({
      // Wer schon gespielt hat, bleibt bei seiner Sprache (früher ohne Wahl: Deutsch)
      lang: ['de', 'en'].includes(s.lang) ? s.lang : 'de',
      sfx: s.sound === false ? 0 : 80,
      music: s.music === false ? 0 : 55,
      vibration: s.vibe !== false,
      colorblind: !!s.colorblind,
      autoX: !!s.autoX,
    }));
  } catch {}
})();

await Kit.init({
  id: 'thermikdoku',
  name: 'Thermikdoku',
  languages: ['en', 'de', 'es', 'fr', 'pt', 'it', 'ja', 'ko', 'tr', 'id', 'ru', 'pl', 'nl', 'zh', 'vi', 'th', 'ar', 'hi', 'uk', 'sv'],
  music: SONG,
  sounds: SOUNDS,
  // Kein Handy-Rahmen auf breiten Bildschirmen: Das Spiel füllt Rechner und Tablet ganz (Wunsch von Tobias, 26.12.2026).
  // Flache Bildschirme bekommen ein eigenes Layout (css/style.css, „Querformat“).
  phoneFrame: false,
  // Android: der normale Medienkanal. Nur ihn nimmt die Bildschirmaufnahme des Handys mit auf (der schnelle Kanal des
  // Browsers läuft an ihr vorbei). Klänge kommen dafür rund 0,27 s nach dem Tippen (gemessen am Pixel 6, Dezember 2026);
  // im Rätsel stört das nicht. Auf iPhone und Rechner bleibt der Standard des Kits.
  audioLatency: /Android/.test(navigator.userAgent) ? 'playback' : undefined,
  extraSettings: [{ key: 'autoX', label: { de: 'Automatische ×', en: 'Automatic ×' }, hint: { de: 'Blockierte Felder anzeigen', en: 'Show blocked cells' }, default: false }],
  onReset: () => resetProgress(),
  // Bewertung erst ab dem dritten gelösten Rätsel: showWin meldet Kit.review.moment() erst ab dann,
  // das Kit fragt nach 10 solchen Momenten, also ab dem zwölften Rätsel, oder ab dem 2. Spieltag.
  review: { wins: 10 },
  // App-Store-ID fest (ohne Manifest-Abfrage). Auf iOS kein Kit-Banner beim Start:
  // Dort zeigt js/appstore.js den Hinweis erst nach dem ersten gelösten Rätsel.
  play: isIOS() ? { apple: APPLE_ID, banner: false } : { apple: APPLE_ID },
});
const sfx = Kit.audio.sfx;
const unlockAudio = () => Kit.audio.unlock();
const vibe = (p) => Kit.vibrate(p);

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

// ---------- Konstanten ----------
// Zonenfarben: 12 Farben im Kreis sortiert (damit auch die Expedition mit 12 Zonen genug hat). Gewohnt sind die
// Bonbon-Pastelltöne; weitere Farbwelten gibt es im Flugbuch (js/schmuck.js, applyLook setzt die gewählte).
let ZONE_COLORS = PALETTES.bonbon;

// Farben so verteilen, dass benachbarte Zonen nie ähnliche Farbtöne haben
function assignZoneColors(n, regions, seed) {
  const rng = mulberry32(seed);
  const adj = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < n * n; i++) {
    const r = (i / n) | 0, c = i % n;
    if (c + 1 < n && regions[i] !== regions[i + 1]) { adj[regions[i]].add(regions[i + 1]); adj[regions[i + 1]].add(regions[i]); }
    if (r + 1 < n && regions[i] !== regions[i + n]) { adj[regions[i]].add(regions[i + n]); adj[regions[i + n]].add(regions[i]); }
  }
  const P = ZONE_COLORS.length;
  const dist = (a, b) => { const d = Math.abs(a - b); return Math.min(d, P - d); };
  for (const minDist of [3, 2, 1]) {
    const pick = new Array(n).fill(-1);
    const used = new Set();
    const order = [...Array(n).keys()].sort((a, b) => adj[b].size - adj[a].size);
    const ok = (function rec(k) {
      if (k === n) return true;
      const g = order[k];
      for (const col of shuffle([...Array(P).keys()], rng)) {
        if (used.has(col)) continue;
        if ([...adj[g]].some((h) => pick[h] >= 0 && dist(pick[h], col) < minDist)) continue;
        pick[g] = col; used.add(col);
        if (rec(k + 1)) return true;
        pick[g] = -1; used.delete(col);
      }
      return false;
    })(0);
    if (ok) return pick.map((k) => ZONE_COLORS[k]);
  }
  return shuffle(ZONE_COLORS.slice(), rng);
}
// Schirmfarben passend zu den Sprites (für Partikel)
const CANOPY_COLORS = ['#ff5a36', '#1f7aff', '#e83e8c', '#14a37f', '#7b2ff7', '#ff8c00'];
const SPARK_COLORS = SPARKS.funken.slice(); // Inhalt wechselt mit den Funken aus dem Flugbuch (applyLook)
const sprite = (k) => `assets/glider-${(k % 6) + 1}.webp`;
const SPRITE_SCARED = 'assets/glider-scared.webp';
const SPRITE_HAPPY = 'assets/glider-happy.webp';
// Bilder vorladen, damit nichts aufblitzt
[1, 2, 3, 4, 5, 6].map((k) => `assets/glider-${k}.webp`).concat([SPRITE_SCARED, SPRITE_HAPPY, 'assets/cloud.webp'])
  .forEach((src) => { const im = new Image(); im.src = src; });

// ---------- Punkte & Ränge ----------
// Grenzen und Belohnungen rechnet js/rang.js; hier kommen nur die Namen dazu (rank.0 … rank.8 in i18n/*.json)
// römische Zahl für die Stufen eines Rangnamens
const roman = (n) => [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']].reduce((out, [v, z]) => { while (n >= v) { out += z; n -= v; } return out; }, '');
function rankInfo(xp) {
  const r = rankAt(xp);
  const name = t(`rank.${r.name}`) + (r.extra ? ` ${roman(r.extra + 1)}` : ''); // Hüpfer, Hüpfer II, …
  return { ...r, name };
}
const rankName = (lvl) => rankInfo(rankXp(lvl)).name;
const XP_BASE = { leicht: 40, mittel: 80, schwer: 150, experte: 260, expedition: 420 };
const DIFF_KEYS = ['leicht', 'mittel', 'schwer', 'experte'];
const ALL_DIFFS = [...DIFF_KEYS, 'expedition'];
// Modifikatoren: frei kombinierbar, gelten für neue Flüge auf allen Stufen (nicht für Tages- und Zeitflug)
const MODS = [
  { key: 'ohnetipps', icon: '💡', bonus: 0.2 },
  { key: 'wolkenflug', icon: '☁️', bonus: 0.3 },
  { key: 'gegenwind', icon: '🌬️', bonus: 0.3 },
];
// Namen und Beschreibungen in der aktuellen Sprache
const modName = (k) => t(`mod.${k}.name`);
const modDesc = (k) => t(`mod.${k}.desc`, { f: fmtNum(WIND_FACTOR) });
const diffName = (k) => t(`diff.${k}`);
const MOD_BY_KEY = Object.fromEntries(MODS.map((m) => [m.key, m]));
const UNLOCK_NAME = (k) => DIFFICULTIES[k] ? diffName(k) : MOD_BY_KEY[k] ? modName(k) : t('zeitflug.name');
const unlockXp = (k) => rankXp(UNLOCK_RANK[k]);
const isUnlocked = (k) => (store.xp || 0) >= unlockXp(k);
const needText = (k) => tp('unlock.need', unlockXp(k) - (store.xp || 0), { name: UNLOCK_NAME(k), lvl: UNLOCK_RANK[k] });
// Gegenwind ohne Bestzeit: feste Grenze je Stufe (Sekunden)
const WIND_DEFAULT = { leicht: 180, mittel: 300, schwer: 600, experte: 1200, expedition: 1800 };
const WIND_FACTOR = 1.5; // Gegenwind: Zeitlimit = Bestzeit × 1,5
const ZEITFLUG_SECONDS = 300;
const ZEITFLUG_XP = 30;

// ---------- Speicher ----------
function defaults() {
  return {
    seenHelp: false,
    stats: {},      // diff -> { solved, best, perfect }
    current: {},    // key -> { puzzle, cells, elapsed, hints, mistakes }
    pool: {},       // diff -> vorab erzeugtes Rätsel
    xp: 0,          // Punkte
    storm: 0,       // Flüge seit dem letzten Gewitterflug (ohne „Leicht“)
    mods: {},       // eingeschaltete Modifikatoren
    zeitflug: { best: 0, runs: 0 },
    // Erster Flug (js/tutorial.js): won = 4×4 gelöst, zählt als erste Landung; sent = schon gezählte Ereignisse
    tut: { started: false, done: false, won: false, sent: [] },
    crew: null, // Piloten (js/crew.js): gesehen, Reihenfolge; cleanCrew füllt gleich nach dem Laden
    rang: null, // Flugbuch (js/rang.js): gezeigte Belohnungen und angelegter Schmuck; cleanRang füllt nach dem Laden
  };
}
const store = { ...defaults(), ...(Kit.store.get('save', {}) || {}) };
// Aufräumen: den Tagesflug gibt es nicht mehr
delete store.daily;
for (const k of Object.keys(store.current)) if (k.startsWith('D')) delete store.current[k];
function save() { Kit.store.set('save', store); }
store.tut ||= defaults().tut;
store.tut.sent ||= [];

// Der Erste Flug liegt unter eigenem Schlüssel „tut“ (früher „leicht“): so bleibt beim Wiederholen ein Leicht-Rätsel erhalten
if (store.current.leicht?.tutorial) { store.current.tut = store.current.leicht; delete store.current.leicht; }
// Angefangener Erster Flug von vor dem Umbau (5×5, zwölf Schritte): bleibt mit allen Feldern erhalten, nur ohne Führung
if (store.current.tut && !isIntro(store.current.tut.puzzle)) store.current.tut.skipped = true;
// Wer schon gespielt hat (Spielstand von vor dem Ersten Flug), bekommt ihn nicht mehr
if (!store.tut.started && ((store.xp || 0) > 0 || Object.keys(store.current).some((k) => k !== 'gast') || Object.values(store.stats).some((s) => s.solved))) store.tut.started = true;
const statsOf = (d) => (store.stats[d] ||= { solved: 0, best: null, perfect: 0 });
// Alle gelösten Rätsel zusammen = Landungen (der Erste Flug zählt als erste, steht aber nicht in der Statistik von „Leicht“)
const solvedTotal = () => Object.values(store.stats).reduce((a, s) => a + (s.solved || 0), 0) + (store.tut.won ? 1 : 0);
{ const known = Array.isArray(store.crew?.order); store.crew = cleanCrew(store.crew, solvedTotal()); if (!known) save(); } // Losglück älterer Stände gleich festhalten

// „Fortschritt löschen“ in den Kit-Einstellungen: Punkte, Statistik und Spielstände weg, Rätselvorrat und Anleitung bleiben
function resetProgress() {
  const { pool, tut } = store;
  for (const k of Object.keys(store)) delete store[k];
  // Nach dem Löschen startet wieder der Erste Flug wie bei einer Neuinstallation (Spielerwunsch);
  // schon gezählte Ereignisse bleiben gemerkt, damit GoatCounter sie nicht doppelt zählt
  Object.assign(store, defaults(), { pool, seenHelp: true, tut: { ...defaults().tut, sent: tut?.sent || [] }, crew: cleanCrew(null), rang: cleanRang(null) });
  save();
  applyLook(); applyDaytime();
  if (currentScreen === 'game') show('home'); else renderHome();
}

// ---------- Gewitterflug ----------
// Nach neun Flügen ab „Mittel“ wird „Neuer Flug“ im Siegfenster zum Gewitterflug: gleiche Stufe, deutlich härter, doppelte
// Punkte. Wer nicht will, fliegt übers Menü normal weiter; das Gewitter wartet, bis es geschafft ist.
const STORM_EVERY = 9;
const STORM_FACTOR = 2;
const stormCurrent = () => Object.values(store.current).some((c) => c.storm);
const stormDue = (d) => d !== 'leicht' && (store.storm || 0) >= STORM_EVERY && !giftDiff() && !store.current[d] && !stormCurrent();
function countStorm(diff) {
  if (G.storm) store.storm = 0;
  else if (diff !== 'leicht') store.storm = Math.min(STORM_EVERY, (store.storm || 0) + 1);
  if (store.storm >= STORM_EVERY - 1 && diff !== 'leicht') refillPool(diff, true); // schon einen Flug vorher suchen
}
// Himmel umschalten (style.css). Nur solange das Brett zu sehen und offen ist
function syncStorm() { document.documentElement.classList.toggle('stormy', !!G.storm && !G.done && currentScreen === 'game'); }

// ---------- Hilfsfunktionen ----------
const fmtTime = (s) => { s = Math.floor(s); const m = Math.floor(s / 60); return `${m}:${String(s % 60).padStart(2, '0')}`; };
// wartet auf das nächste Bild – mit Zeitlimit, falls der Tab im Hintergrund ist
const nextFrame = () => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(r)); setTimeout(r, 60); });
// Testzugang (nur mit #debug in der Adresse): feste Rätsel-Seeds, damit Vorführungen gleich ablaufen
const DEBUG = location.hash === '#debug';
let debugSeed = 20261126;
const randomSeed = () => DEBUG ? (debugSeed = (Math.imul(debugSeed, 1664525) + 1013904223) >>> 0)
  : crypto.getRandomValues(new Uint32Array(1))[0];

// ---------- Flugbuch: Stand und Aussehen (js/rang.js, js/schmuck.js) ----------
// Alles im Flugbuch wird erspielt, einen Kauf dafür gibt es nicht. Einzige Kleinigkeit: Wer „Werbung entfernen“ gekauft hat,
// bekommt die Farbwelt Regenbogen sofort (GIFT). 'owned' gekauft · 'offer' der Store bietet den Kauf gerade an (nur in der App) ·
// 'none' Browser oder kein Store: Dann sagt das Spiel dazu nichts, es verspricht dort nichts (Vorgabe des Kits).
// Vorspielen: ?dank=offer#debug zeigt den Hinweis im Flugbuch, ein Tipp darauf „kauft“ ohne Store; ?dank=owned
const NO_ADS = 'remove_ads';
let debugDank = DEBUG ? new URLSearchParams(location.search).get('dank') : null;
function noAdsState() {
  if (debugDank) return debugDank;
  const p = Kit.shop.get(NO_ADS);
  return p.owned ? 'owned' : p.available ? 'offer' : 'none';
}
const noAds = () => noAdsState() === 'owned';
{
  const first = !store.rang; // älterer Spielstand ohne Flugbuch (oder ganz neu)
  store.rang = cleanRang(store.rang);
  if (first) {
    // Wer „Immer Tag“ oder „Immer Nacht“ in den Einstellungen hatte, behält seinen Himmel (die Einstellung gibt es nicht mehr)
    const old = `sky:${Kit.settings.sky}`;
    if (['sky:tag', 'sky:nacht'].includes(old)) { store.rang.own.push(old); store.rang.use.sky = old; }
    grant(store.rang, store.xp || 0, { noAds: noAds() }); // unten geht die Truhe still auf
  }
  // Truhen, die dem Rang zustehen und fehlen (älterer Spielstand, oder neue Schmuckstücke seit einem Update), liegen
  // gleich im Flugbuch: still, ohne Feier, „Neu“ am Rang weist darauf hin. Eine Truhe, die nur nicht geöffnet wurde
  // (App geschlossen), bleibt zu und geht nach dem nächsten Flug auf (chestWaits).
  if (fill(store.rang, store.rang.got, { noAds: noAds() }).length || first) { openChest(store.rang); save(); }
  if (noAds() && !store.rang.gift) { thank(store.rang); save(); } // Kauf von früher oder auf einem anderen Gerät
}
// Gewählte Farbwelt und Funken anwenden (Himmel: applyDaytime). Fällt auf das Gewohnte zurück, wenn etwas nicht (mehr) gehört.
function applyLook() {
  const na = noAds();
  ZONE_COLORS = PALETTES[using(store.rang, 'pal', na).slice(4)] || PALETTES.bonbon;
  const fx = using(store.rang, 'fx', na).slice(3), key = SPARKS[fx] ? fx : 'funken';
  SPARK_COLORS.splice(0, SPARK_COLORS.length, ...SPARKS[key]);
  SPARK_TPL = tpl('spark', `<svg viewBox="${FX_BOX}"><path d="${SHAPES[key]}"/></svg>`);
  // Kreuz-Zeichen: Alle Kreuze zeigen auf das Symbol #i-x; sein Inhalt wird getauscht, auch in schon gesetzten Feldern
  const mark = using(store.rang, 'x', na).slice(2), m = MARKS[mark] || MARKS.kreuz;
  if (lookNow.x !== mark) { $('#i-x').innerHTML = m.svg; document.documentElement.style.setProperty('--xs', `${m.size}%`); lookNow.x = mark; }
  // Landschaft unten und Gäste am Himmel
  const land = using(store.rang, 'land', na).slice(5), l = LANDS[land] || LANDS.huegel;
  if (lookNow.land !== land) { const h = $('.hills'); h.setAttribute('preserveAspectRatio', l.fit); h.innerHTML = l.svg; lookNow.land = land; }
  const gast = using(store.rang, 'gast', na).slice(5), g = GUESTS[gast] || GUESTS.keine;
  if (lookNow.gast !== gast) { $('#guests').innerHTML = g.html; lookNow.gast = gast; }
}
const lookNow = {}; // was gerade im Bild ist: nur tauschen, wenn sich etwas ändert
// Punkte gutschreiben. Neu erreichte Ränge teilen ihre Belohnungen sofort aus
// (gezeigt werden sie später im Gewinnfenster, verloren geht nichts, wenn die App vorher zugeht).
function earn(base) {
  const xpBefore = store.xp || 0;
  store.xp = xpBefore + base;
  const g = grant(store.rang, store.xp, { noAds: noAds() });
  return { gain: base, xpBefore, up: { fixed: g?.fixed || [], items: g?.items || [] } };
}

// Wer in welcher Zone fliegt: Tierpiloten der Crew, sonst die sechs bunten Schirme (js/crew.js)
const teamSrc = (k) => { const m = G.team[k % (G.team.length || 1)]; return !m ? sprite(k) : m.pilot ? pilotSrc(m.pilot) : sprite(m.base); };
const teamColor = (k) => { const m = G.team[k % (G.team.length || 1)]; return m?.pilot ? m.pilot.color : CANOPY_COLORS[(m ? m.base : k) % 6]; };
const teamAnimal = (k) => !!G.team[k % (G.team.length || 1)]?.pilot;

function gliderHTML(k, src = teamSrc(k)) {
  return `<div class="g-bob" style="--bd:-${(Math.random() * 3).toFixed(2)}s"><img src="${src}" alt="" draggable="false"></div>`;
}
const X_HTML = '<svg class="x" viewBox="0 0 24 24"><use href="#i-x"/></svg>';

// ---------- Rätsel-Erzeugung im Hintergrund ----------
let worker = null;
const pending = new Map();
let reqId = 0;
function syncGenerate(job) {
  setTimeout(() => job.resolve(job.storm ? generateStorm(job.difficulty, job.seed) : generateForDifficulty(job.difficulty, job.seed)), 0);
}
try {
  worker = new Worker('js/worker.js', { type: 'module' });
  worker.onmessage = (e) => {
    const job = pending.get(e.data.id);
    if (!job) return;
    pending.delete(e.data.id);
    if (e.data.error) syncGenerate(job); else job.resolve(e.data.puzzle);
  };
  worker.onerror = () => {
    worker = null;
    for (const job of pending.values()) syncGenerate(job);
    pending.clear();
  };
} catch { worker = null; }

function generate(difficulty, storm = false, seed = randomSeed()) {
  return new Promise((resolve) => {
    const job = { difficulty, seed, storm, resolve };
    if (!worker) return syncGenerate(job);
    const id = ++reqId;
    pending.set(id, job);
    worker.postMessage({ id, difficulty, seed, storm });
  });
}

const refilling = new Set();
function refillPool(d, storm = false) {
  const slot = storm ? `storm-${d}` : d;
  if (store.pool[slot] || refilling.has(slot)) return;
  refilling.add(slot);
  generate(d, storm).then((p) => { store.pool[slot] = p; save(); refilling.delete(slot); });
}
async function takeStorm(d) {
  const p = store.pool[`storm-${d}`];
  delete store.pool[`storm-${d}`];
  return p || generate(d, true);
}
async function takePuzzle(d) {
  let p = store.pool[d];
  if (p) { delete store.pool[d]; save(); }
  else p = await generate(d);
  refillPool(d);
  return p;
}

// ---------- Screens ----------
let currentScreen = 'home';
function show(name) {
  $$('.screen').forEach((s) => s.classList.toggle('active', s.id === `screen-${name}`));
  if (name !== 'game') { hideToast(); coach.stop(); }
  // zurück in den laufenden Ersten Flug (z. B. aus den Flugregeln): Führung wieder einblenden
  else if (G.tutorial && G.cells && !G.done && !coach.active) coach.start();
  currentScreen = name;
  syncStorm();
  document.documentElement.dataset.screen = name; // für den stehenden Punktehimmel im Rätsel (style.css)
  wake();
  setMusic(name === 'game' ? 'play' : 'menu');
  if (name === 'home') { renderHome(); maybeShowAppStoreHint(solvedTotal()); }
  else hideAppStoreHint();
  if (name !== 'game') pauseTimer(); else resumeTimer();
}

// ---------- Home ----------
function renderHome() {
  const r = rankInfo(store.xp || 0);
  $('#rank-lvl').textContent = r.lvl;
  $('#rank-name').textContent = r.name;
  // Flugbuch: „Neu“, solange etwas ungesehen ist
  $('#rank-new').hidden = !store.rang.news;
  setTimeout(() => setRankBar($('#rank-fill'), r.frac), 400);
  // Aufgeräumtes Menü (Wunsch 26.12.2026): Die vier Stufen stehen immer da. Expedition, Zeitflug und die Extras erst,
  // wenn sie offen sind oder einer der nächsten zwei Ränge sie bringt. Was später kommt, steht im Flugbuch.
  const near = (k) => isUnlocked(k) || UNLOCK_RANK[k] <= r.lvl + 2; // einer der nächsten zwei Ränge bringt es
  const rankHint = (k) => t('home.modRank', { lvl: UNLOCK_RANK[k] });
  skyCrew(); // neuer Tierpilot oder gelöschter Fortschritt: Hintergrund-Flieger anpassen
  // Flugkarten: Name und, sobald geflogen, der Stand. Gesperrt: nur Schloss und Rang (die Punkte nennt der Tipp aufs Schloss).
  const gd = giftDiff();
  const cards = ALL_DIFFS.filter((k) => DIFF_KEYS.includes(k) || near(k) || gd === k).map((k) => {
    const st = statsOf(k);
    const resume = store.current[k] || (k === 'leicht' && store.current.tut) ? `<span class="badge">${t('home.resume')}</span>` : '';
    const gift = gd === k, locked = !isUnlocked(k) && !gift;
    const info = locked ? rankHint(k) : st.solved ? t('home.solved', { n: st.solved, time: fmtTime(st.best) }) : '';
    return `<button class="diff-card diff-${k}${locked ? ' locked' : ''}" data-diff="${k}"${locked ? ` aria-label="${t('home.lockedAria', { name: diffName(k) })}"` : ''}>
      ${locked ? '<span class="diff-lock" aria-hidden="true">🔒</span>' : gift ? `<span class="badge">${t('gift.badge')}</span>` : resume}
      <span class="diff-name">${diffName(k)}</span>
      ${info ? `<span class="diff-info">${info}</span>` : ''}
    </button>`;
  });
  // Zeitflug als Karte im selben Raster (spart die eigene Zeile)
  if (near('zeitflug')) {
    const zl = !isUnlocked('zeitflug');
    const zi = zl ? rankHint('zeitflug') : store.zeitflug.best ? t('zeitflug.record', { n: store.zeitflug.best }) : t('zeitflug.duration');
    cards.push(`<button class="diff-card diff-zeit${zl ? ' locked' : ''}" data-action="zeitflug">
      ${zl ? '<span class="diff-lock" aria-hidden="true">🔒</span>' : ''}
      <span class="diff-name"><svg class="diff-ico" aria-hidden="true"><use href="#i-clock"/></svg>${t('zeitflug.name')}</span>
      <span class="diff-info">${zi}</span>
    </button>`);
  }
  $('#diff-grid').innerHTML = cards.join('');
  // Extras
  const shown = MODS.filter((m) => near(m.key));
  $('#mods').hidden = !shown.length;
  $('#mods-list').innerHTML = shown.map((m) => {
    const locked = !isUnlocked(m.key);
    const on = !locked && !!store.mods[m.key];
    return `<button class="mod${on ? ' on' : ''}${locked ? ' locked' : ''}" data-mod="${m.key}" aria-pressed="${on}">
      <span class="mod-ico" aria-hidden="true">${locked ? '🔒' : m.icon}</span><span>${modName(m.key)}</span>
      ${locked ? `<small>${rankHint(m.key)}</small>` : ''}
    </button>`;
  }).join('');
  // mehr als die vier Stufen: Untertitel weg, Logo kleiner (css: has-extras)
  $('#screen-home').classList.toggle('has-extras', cards.length > DIFF_KEYS.length || shown.length > 0);
}

// ---------- Spielzustand ----------
const G = {
  key: null, mode: 'free', diff: 'leicht',
  n: 5, regions: null, solution: null, colors: null,
  cells: null, history: [], hints: 0, mistakes: 0,
  videoHints: 0,         // Tipps gegen Video in diesem Rätsel (höchstens HINT_VIDEO_MAX)
  elapsed: 0, startedAt: null, done: false,
  cellEls: [],
  combo: 0, bestCombo: 0, lastPlace: 0, comboT: null, milestones: new Set(),
  mods: {}, limit: null, // Modifikatoren dieses Flugs, Zeitlimit bei Gegenwind
  run: null,             // laufender Zeitflug: { solved, elapsed, next }
  storm: false,          // Gewitterflug?
  tutorial: false,       // läuft gerade der Erste Flug?
  team: [],              // wer fliegt in welcher Zone: { pilot } oder { base }
  dtHint: false,         // Hinweis „doppelt tippen“ in diesem Rätsel schon gezeigt
};
let timerInt = null;
if (DEBUG) window.thermikDebug = { G, store };

function pauseTimer() {
  if (G.startedAt != null) { G.elapsed += (performance.now() - G.startedAt) / 1000; G.startedAt = null; }
  clearTimeout(timerInt); timerInt = null;
  saveProgress();
}
function resumeTimer() {
  if (G.done || !G.cells || currentScreen !== 'game') return;
  if (G.startedAt == null) G.startedAt = performance.now();
  clearTimeout(timerInt);
  tickTimer();
}
// Die Anzeige ändert sich nur auf ganzen Sekunden: genau dann einmal aufwachen statt zweimal pro Sekunde
function tickTimer() {
  updateTimer();
  if (G.done || G.startedAt == null) return;
  const e = currentElapsed();
  timerInt = setTimeout(tickTimer, (Math.floor(e) + 1 - e) * 1000 + 15);
}
function currentElapsed() { return G.elapsed + (G.startedAt != null ? (performance.now() - G.startedAt) / 1000 : 0); }
// Großes leichtes Brett in „Mittel“: doppelt so viele Felder wie sonst, also auch doppelt so viel Zeit
const bigFactor = (p, diff) => (diff === 'mittel' && p.n > 7 ? 2 : 1);
function timeLimit() { return G.mode === 'zeitflug' ? ZEITFLUG_SECONDS : G.mods.gegenwind ? G.limit : null; }
function updateTimer() {
  const limit = timeLimit();
  const t = $('#timer');
  if (limit == null) { t.textContent = fmtTime(currentElapsed()); t.className = 'timer'; return; }
  const left = Math.max(0, limit - currentElapsed());
  t.textContent = fmtTime(Math.ceil(left));
  t.className = 'timer countdown' + (G.mode === 'zeitflug' ? ' zeit' : '') + (left <= Math.min(30, limit * 0.2) ? ' low' : '');
  if (left <= 0 && !G.done && G.cells) timeUp();
}

// ---------- Ruhe beim Nachdenken (Akku) ----------
// Nach 20 s ohne Eingabe im Rätsel kommt der Hintergrund zur Ruhe (html.resting), jede Eingabe weckt ihn.
// Ein einziger Timer, der bei Eingaben neu gestellt wird: kein Abfragen im Leerlauf.
const REST_MS = 20000;
let restT = null;
const isResting = () => document.documentElement.classList.contains('resting');
function wake() {
  if (isResting()) document.documentElement.classList.remove('resting');
  clearTimeout(restT);
  restT = currentScreen === 'game' ? setTimeout(() => document.documentElement.classList.add('resting'), REST_MS) : null;
  // In den ersten Rätseln nach dem Ersten Flug: 14 s ohne Eingabe, dann wackelt einmal der Tipp-Knopf
  clearTimeout(nudgeT);
  nudgeT = currentScreen === 'game' && !G.tutorial && !G.done && solvedTotal() < EARLY_FLIGHTS ? setTimeout(nudgeHint, NUDGE_MS) : null;
}
const NUDGE_MS = 14000;
const EARLY_FLIGHTS = 4; // so viele Landungen lang kommen sanfte 5×5-Rätsel und der Hinweis auf den Tipp-Knopf
let nudgeT = null;
function nudgeHint() {
  if (currentScreen !== 'game' || G.tutorial || G.done || !G.cells || kitPaused || document.hidden || G.mods.ohnetipps) return;
  bumpTool('hint', 'wiggle');
}
for (const type of ['pointerdown', 'keydown', 'wheel']) addEventListener(type, wake, { capture: true, passive: true });

const kitDialogOpen = () => !!document.querySelector('dialog.kit-dialog[open]');
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseTimer(); else if (currentScreen === 'game' && !kitDialogOpen()) resumeTimer();
});
// Einstellungen, Datenschutz & Co. (Kit-Dialoge) halten die Flugzeit an
let kitPaused = false;
Kit.on('pause', (paused) => {
  kitPaused = paused; syncBackdrop();
  if (paused) pauseTimer(); else if (currentScreen === 'game') resumeTimer();
});
// Liegt ein Dialog oben, steht der Hintergrund still (html.dlg-open in style.css)
function syncBackdrop() {
  document.documentElement.classList.toggle('dlg-open', kitPaused || !!document.querySelector('.modal.show, .rankup.show'));
}
Kit.on('settings', ({ key }) => { if (key === 'autoX' && G.cells) render(); });

// Beim Tippen nur vormerken: Der ganze Spielstand als JSON in den Speicher kostet auf Handys
// ein paar Millisekunden, die sonst genau in dem Bild fehlen, das den Tipp zeigt.
let saveT = null;
function saveSoon() {
  clearTimeout(saveT);
  saveT = setTimeout(saveProgress, 400);
}
addEventListener('pagehide', () => saveProgress());
function saveProgress() {
  clearTimeout(saveT); saveT = null;
  if (!G.key || !G.cells || G.done) return;
  const cur = store.current[G.key];
  if (!cur) return;
  cur.cells = Array.from(G.cells);
  cur.elapsed = Math.floor(G.elapsed);
  cur.hints = G.hints;
  cur.videoHints = G.videoHints || 0;
  cur.mistakes = G.mistakes;
  cur.bestCombo = G.bestCombo;
  save();
}

// ---------- Rätsel von einem Freund (js/post.js) ----------
// Liegt unter eigenem Schlüssel „gast“: Das eigene angefangene Rätsel derselben Stufe bleibt erhalten und kommt danach wieder dran.
const giftDiff = () => store.current.gast?.puzzle?.difficulty || null;
// Nach dem Gast-Rätsel geht es auf einer Stufe weiter, die schon offen ist
const openDiff = (d) => (isUnlocked(d) ? d : [...ALL_DIFFS].reverse().find((k) => ALL_DIFFS.indexOf(k) < ALL_DIFFS.indexOf(d) && isUnlocked(k)) || 'leicht');
function receive(puzzle) {
  if (!puzzle) return;
  saveProgress();
  const same = store.current.gast && linkFor(store.current.gast.puzzle) === linkFor(puzzle); // zweimal auf denselben Link getippt: weiterspielen
  if (!same) store.current.gast = { puzzle, cells: null, elapsed: 0, hints: 0, mistakes: 0, mods: {}, limit: null };
  save();
  crewEvent('raetsel-angekommen', 'freund');
  // Ganz neu im Spiel: erst der Erste Flug, das Rätsel des Freundes kommt gleich danach
  if (!solvedTotal() && !store.tut.done) return;
  Kit.splashDone.then(() => {
    $$('.modal.show').forEach((m) => closeModal(`#${m.id}`));
    $('#rankup').classList.remove('show'); endParty(); syncBackdrop();
    store.seenHelp = true;
    startGame({ mode: 'free', diff: puzzle.difficulty });
  });
}
async function arrivals() {
  const web = arrivalFrom({ search: location.search });
  if (web) { history.replaceState(null, '', location.pathname); receive(web); }
  const A = window.Werft?.arrival;
  if (!A) return;
  A.onLink = (link) => receive(arrivalFrom({ link })); // App war schon offen
  const r = await Promise.resolve(A.read()).catch(() => null) || {};
  if (r.link) { receive(arrivalFrom({ link: r.link })); return; }
  // Die Herkunft der Installation meldet Google Play bei jedem Start wieder: nur einmal beachten
  if (r.referrer && !Kit.store.get('referrerSeen', false)) { Kit.store.set('referrerSeen', true); receive(arrivalFrom({ referrer: r.referrer })); }
}

let startToken = 0;
async function startGame({ mode, diff, fresh = false, tutorial = false, storm = false }) {
  unlockAudio();
  hideToast();
  pauseTimer();
  const token = ++startToken;
  let key, getPuzzle, intro = false;
  if (mode === 'zeitflug') {
    diff = 'leicht';
    key = null;
    if (fresh || !G.run) G.run = { solved: 0, elapsed: 0, hints: 0, bestCombo: 0, next: null };
    const next = G.run.next;
    G.run.next = null;
    getPuzzle = () => next || generate('leicht');
  } else {
    // Erster Flug (4×4, js/tutorial.js): beim allerersten Start, wenn er noch offen ist oder aus der Anleitung
    const firstFlight = tutorial || (mode === 'free' && diff === 'leicht' && (!store.tut.started || !!store.current.tut));
    if (firstFlight) diff = 'leicht';
    intro = firstFlight && isIntro(store.current.tut?.puzzle || TUTORIAL_PUZZLE);
    if (fresh && giftDiff() === diff && G.key === 'gast') delete store.current.gast; // „Anderes Rätsel“ im Gast-Rätsel
    key = firstFlight ? 'tut' : giftDiff() === diff ? 'gast' : diff;
    G.flightNo = statsOf(diff).solved + 1;
    if (fresh && key !== 'gast') delete store.current[key];
    const early = solvedTotal();
    getPuzzle = firstFlight ? () => Promise.resolve(TUTORIAL_PUZZLE)
      // die ersten Rätsel danach sind sicher klein und einfach, statt zufällig 6×6
      : diff === 'leicht' && early < EARLY_FLIGHTS ? () => Promise.resolve(generateFirstFlight(early, randomSeed()))
      : () => (storm ? takeStorm(diff) : takePuzzle(diff));
  }
  G.mode = mode; G.diff = diff; G.tutorial = intro;
  G.storm = mode === 'free' && !!(store.current[key] ? store.current[key].storm : storm); G.done = false;
  const { title, sub } = gameHeader();
  $('#game-title').textContent = title;
  $('#game-sub').textContent = sub;
  $('#timer').textContent = '0:00';
  $('#board').innerHTML = '';
  $('#progress').innerHTML = '';
  G.cells = null; G.key = null;
  show('game');

  let cur = key && store.current[key];
  if (!cur) {
    const loadT = setTimeout(() => $('#loading').classList.add('show'), 120);
    await nextFrame();
    const puzzle = await getPuzzle();
    clearTimeout(loadT);
    if (token !== startToken) return;
    const mods = mode === 'free' ? Object.fromEntries(MODS.filter((m) => store.mods[m.key] && isUnlocked(m.key)).map((m) => [m.key, true])) : {};
    if (G.storm) delete mods.gegenwind; // Zeitlimit aus normalen Flügen wäre hier unfair
    const best = statsOf(diff).best;
    const limit = mods.gegenwind ? (best ? Math.max(60, Math.round(best * WIND_FACTOR)) : WIND_DEFAULT[diff]) * bigFactor(puzzle, diff) : null;
    cur = puzzle.tutorial
      ? { puzzle, cells: null, elapsed: 0, hints: 0, mistakes: 0, mods: {}, limit: null, tutorial: true }
      : { puzzle, cells: null, elapsed: 0, hints: 0, mistakes: 0, mods, limit };
    if (G.storm) cur.storm = true;
    if (cur.tutorial) { store.tut.started = true; store.seenHelp = true; tutEvent('neu-start'); }
    if (key) { store.current[key] = cur; save(); }
  }
  $('#loading').classList.remove('show');
  const p = cur.puzzle;
  const n = p.n;
  if (key === 'gast' && !cur.seen) { cur.seen = true; save(); setTimeout(() => { if (G.key === 'gast') toast(t('gift.toast'), 'good'); }, 500); }
  G.key = key; G.n = n; G.regions = p.regions; G.solution = p.solution;
  G.colors = assignZoneColors(n, p.regions, p.colorSeed);
  // Im Ersten Flug nur die bunten Schirme: Der erste Tierpilot ist die Überraschung danach
  // Wer zuletzt dazukam, fliegt sicher mit, der Rest der Crew wechselt von Rätsel zu Rätsel
  const crew = isIntro(p) ? cleanCrew(null) : store.crew;
  G.team = lineup(n, { crew, seed: p.colorSeed, guests: joined(crew).slice(-1), rng: mulberry32 });
  G.cells = new Uint8Array(n * n);
  if (cur.cells && cur.cells.length === n * n) cur.cells.forEach((v, i) => (G.cells[i] = v));
  G.hints = cur.hints || 0; G.mistakes = cur.mistakes || 0; G.elapsed = cur.elapsed || 0;
  G.mods = cur.mods || {}; G.limit = cur.limit || null;
  if (mode === 'zeitflug') { G.elapsed = G.run.elapsed; G.run.next = generate('leicht'); }
  else G.run = null;
  $('#screen-game').classList.toggle('no-hints', !!G.mods.ohnetipps);
  G.history = []; G.done = false; G.startedAt = null;
  G.combo = 0; G.bestCombo = mode === 'zeitflug' ? G.run.bestCombo : cur.bestCombo || 0; G.lastPlace = 0; G.milestones = new Set();
  $('#combo').classList.remove('show');
  G.tutorial = isIntro(p) && !cur.skipped; G.dtHint = false; toggles.length = 0;
  G.videoHints = cur.videoHints || 0;
  closeHintWait();
  syncHintCd();
  updateGameSub();
  buildBoard();
  render({ initial: true });
  if (G.tutorial) coach.start(); else coach.stop();
  resumeTimer();
  wake(); // stellt im Ersten Flug auch die Uhr für den Tipp-Knopf
}

// ---------- Board ----------
function buildBoardInto(el, n, regions, colors) {
  el.innerHTML = '';
  el.style.setProperty('--n', n);
  el.style.setProperty('--thick', n <= 6 ? '3px' : n <= 8 ? '2.5px' : '2px');
  // Farbwelt des Bretts (js/schmuck.js): Muster als Hintergrund-Ebene der Felder, Nordlicht dazu mit hellen Linien (css: data-world).
  // Abgelesen an den Farben, nicht an der Einstellung: Ein gespeichertes Rätsel behält die Welt, in der es begonnen wurde.
  const world = worldOf(colors[0]) || '';
  el.dataset.world = world;
  el.style.setProperty('--pat', patternLayer(world));
  // Linien als Innenschatten: sie belegen keinen Platz, so liegt der Glanz in jedem Feld gleich hoch
  const edge = (isZone) => isZone ? ['var(--thick)', 'var(--zl)'] : ['1px', 'var(--thin)'];
  const els = [];
  for (let i = 0; i < n * n; i++) {
    const r = (i / n) | 0, c = i % n;
    const d = document.createElement('div');
    d.className = 'cell';
    d.dataset.i = i;
    d.style.setProperty('--rc', colors[regions[i]]);
    // Symbol je Zonenfarbe (nur im Farbenblind-Modus sichtbar), gleiche Farbe = gleiches Symbol
    const k = ZONE_COLORS.indexOf(colors[regions[i]]);
    d.insertAdjacentHTML('beforeend', `<svg class="zsym" aria-hidden="true"><use href="#z${k >= 0 ? k : regions[i] % 12}"/></svg><i class="adot"></i>`);
    if (r > 0) { const [w, col] = edge(regions[i] !== regions[i - n]); d.style.setProperty('--bt', w); d.style.setProperty('--bct', col); }
    if (c > 0) { const [w, col] = edge(regions[i] !== regions[i - 1]); d.style.setProperty('--bl', w); d.style.setProperty('--bcl', col); }
    // Kreuzungspunkt füllen, wenn eine Zonenlinie von oben oder links in die Ecke läuft
    if (r > 0 && c > 0) {
      const tl = regions[i - n - 1];
      if (tl !== regions[i - n] || tl !== regions[i - 1]) d.style.setProperty('--corner', 'var(--zl)');
    }
    el.appendChild(d);
    els.push(d);
  }
  return els;
}

function buildBoard() {
  const board = $('#board');
  G.cellEls = buildBoardInto(board, G.n, G.regions, G.colors);
  board.classList.remove('enter', 'won');
  void board.offsetWidth;
  board.classList.add('enter');
  $('#progress').innerHTML = Array.from({ length: G.n }, (_, i) => {
    return `<div class="pg" style="--k:${i}"><img src="${teamSrc(i)}" alt=""></div>`;
  }).join('');
}

function analyze() {
  const { n, cells, regions } = G;
  const gl = [];
  for (let i = 0; i < n * n; i++) if (cells[i] === 2) gl.push(i);
  const conflict = new Set();
  const reasons = new Map();
  for (let a = 0; a < gl.length; a++) {
    for (let b = a + 1; b < gl.length; b++) {
      const why = clash(gl[a], gl[b]);
      if (why) { conflict.add(gl[a]); conflict.add(gl[b]); reasons.set(gl[a], why); reasons.set(gl[b], why); }
    }
  }
  const blocked = new Uint8Array(n * n);
  for (const g of gl) {
    const gr = (g / n) | 0, gc = g % n, rg = regions[g];
    for (let i = 0; i < n * n; i++) {
      if (i === g) continue;
      const r = (i / n) | 0, c = i % n;
      if (r === gr || c === gc || regions[i] === rg || (Math.abs(r - gr) <= 1 && Math.abs(c - gc) <= 1)) blocked[i] = 1;
    }
  }
  return { gl, conflict, reasons, blocked };
}

function clash(a, b) {
  const n = G.n;
  const ar = (a / n) | 0, ac = a % n, br = (b / n) | 0, bc = b % n;
  if (Math.abs(ar - br) <= 1 && Math.abs(ac - bc) <= 1) return 'touch';
  if (ar === br) return 'row';
  if (ac === bc) return 'col';
  if (G.regions[a] === G.regions[b]) return 'zone';
  return null;
}

function render({ initial = false, animate = new Set() } = {}) {
  const { n, cells } = G;
  const info = analyze();
  for (let i = 0; i < n * n; i++) {
    const el = G.cellEls[i];
    const v = cells[i];
    // ×
    let x = el.querySelector('.x');
    if (v === 1 && !x) { el.insertAdjacentHTML('beforeend', X_HTML); }
    if (v !== 1 && x) x.remove();
    el.classList.toggle('has-x', v === 1);
    // Schirm
    let g = el.querySelector('.g-wrap:not(.leave)');
    if (v === 2 && !g) {
      g = document.createElement('div');
      g.className = 'g-wrap' + (initial || !animate.has(i) ? ' noanim' : '');
      if (initial) g.classList.remove('noanim');
      if (initial) g.style.animationDelay = `${0.25 + Math.random() * 0.3}s`;
      g.innerHTML = gliderHTML(G.regions[i]);
      el.appendChild(g);
    }
    if (v !== 2 && g) {
      g.classList.add('leave');
      setTimeout(() => g.remove(), 300);
    }
    el.classList.toggle('has-g', v === 2);
    el.classList.toggle('conflict', info.conflict.has(i));
    if (v === 2 && g) {
      const img = g.querySelector('img');
      // Tiere behalten beim Zusammenstoß ihr Gesicht und bekommen einen Schweißtropfen (style.css)
      const animal = teamAnimal(G.regions[i]);
      g.classList.toggle('animal', animal);
      const want = info.conflict.has(i) && !animal ? SPRITE_SCARED : teamSrc(G.regions[i]);
      if (img && !img.src.endsWith(want)) img.src = want;
    }
    el.classList.toggle('auto', Kit.settings.autoX && !G.mods.wolkenflug && !!info.blocked[i]);
  }
  // Fortschritt
  const pgs = $$('#progress .pg');
  const good = info.gl.length - info.conflict.size;
  pgs.forEach((p, k) => {
    const on = k < info.gl.length;
    if (on && !p.classList.contains('on')) { p.classList.add('on'); }
    if (!on) p.classList.remove('on');
    p.classList.toggle('bad', on && k >= good);
  });
  $('#progress').classList.toggle('full', info.gl.length === G.n && !info.conflict.size);
  return info;
}

// ---------- Aktionen ----------
function pushHistory() {
  G.history.push(G.cells.slice());
  if (G.history.length > 300) G.history.shift();
}

function setCells(changes, { sound = true, hint = false } = {}) {
  // changes: [[i, v], ...]
  const before = analyze();
  const animate = new Set();
  let placed = null, marked = false, removed = false;
  for (const [i, v] of changes) {
    const old = G.cells[i];
    if (old === v) continue;
    G.cells[i] = v;
    if (v === 2) { animate.add(i); placed = i; }
    else if (v === 1) marked = true;
    if (old === 2) removed = true;
  }
  // Feldmitte messen, bevor etwas am DOM geändert wird: Danach würde jede Messung ein Layout erzwingen
  const at = placed != null ? cellCenter(placed) : null;
  const info = render({ animate });
  if (placed != null) {
    puff(placed);
    const newConflict = [...info.conflict].some((i) => !before.conflict.has(i));
    if (newConflict && info.conflict.has(placed)) {
      G.mistakes++;
      breakCombo();
      if (sound) sfx.bad();
      vibe([30, 50, 30]);
      const why = info.reasons.get(placed);
      toast(t(`conflict.${why}`), 'bad');
      quake();
      const chip = document.querySelector(`.chip[data-rule="${{ row: 'line', col: 'line', zone: 'zone', touch: 'touch' }[why]}"]`);
      if (chip) { chip.classList.remove('alert'); void chip.offsetWidth; chip.classList.add('alert'); setTimeout(() => chip.classList.remove('alert'), 1600); }
    } else {
      if (sound) sfx.place();
      vibe(12);
      ripple(placed);
      burst(at.x, at.y, 9, [teamColor(G.regions[placed]), ...SPARK_COLORS], { spread: at.w * 1.1, size: Math.max(10, at.w * 0.28) });
      if (!hint) bumpCombo(at); else breakCombo();
      milestone(info);
    }
  } else if (marked) { if (sound) sfx.mark(); vibe(5); }
  else if (removed) { if (sound) sfx.remove(); vibe(5); }
  saveSoon();
  if (G.tutorial) coach.update();
  checkWin(info);
}

// ---------- Belohnungs-Effekte ----------
function cellCenter(i) {
  const r = G.cellEls[i].getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width };
}
// Vorlagen für Partikel: klonen ist billiger, als für jedes Teilchen HTML zu parsen
const tpl = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
// Funken und Konfetti-Sterne sind 24er-Formen mit Umrisslinie. Ihr SVG bekommt ringsum 4 Einheiten Luft (FX_BOX, dazu die
// Größe 133 % in style.css), damit die Linie samt Spitzen IM Kästchen liegt. Ragt sie heraus (overflow: visible), zeichnet
// Chrome das Teil bei jeder Bewegung neu, statt es nur zu verschieben: In der Android-App fiel dadurch in der Truhen-Party
// jedes zweite Bild aus (gemessen 26.12.2026, siehe NOTES.md).
const FX_BOX = '-4 -4 32 32';
let SPARK_TPL = tpl('spark', `<svg viewBox="${FX_BOX}"><use href="#i-spark" width="24" height="24"/></svg>`);
applyLook(); // Farbwelt und Funken aus dem Flugbuch
function burst(x, y, count = 10, colors = SPARK_COLORS, { spread = 70, size = 14 } = {}) {
  count = Math.round(count * Kit.motion); // weniger Funken bei „Animationen reduzieren“
  // Die Funken eines Häppchens in einem Rutsch einhängen und mit einem Timer wieder entfernen
  const spray = (from, step) => {
    const frag = document.createDocumentFragment(), els = [];
    for (let k = from; k < count; k += step) {
      const a = (k / count) * Math.PI * 2 + Math.random() * 0.6;
      const d = spread * (0.5 + Math.random() * 0.7);
      const el = SPARK_TPL.cloneNode(true);
      el.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--s:${size * (0.6 + Math.random() * 0.8)}px;--c:${colors[k % colors.length]};--r:${(Math.random() - 0.5) * 540}deg;--t:${0.6 + Math.random() * 0.4}s`;
      frag.appendChild(el); els.push(el);
    }
    $('#fx').appendChild(frag);
    setTimeout(() => els.forEach((el) => el.remove()), 1100);
  };
  // Große Sträuße (Truhe: 34) über ein paar Bilder verteilt einhängen, je Bild höchstens 6 Funken reihum: Jeder Funke
  // ist eine eigene Ebene, und die Android-App hält das Bild an, bis alle neuen Ebenen gezeichnet sind (rund 1,4 ms je
  // Ebene). Der Strauß geht so in 0,05 s auf statt in einem Bild; das sieht man nicht.
  const steps = count > 20 ? Math.ceil(count / 6) : 1;
  let k = 0;
  const next = () => { spray(k, steps); if (++k < steps) requestAnimationFrame(next); };
  next();
}
function popup(text, x, y, { color = '#fff', size = 24 } = {}) {
  const el = document.createElement('div');
  el.className = 'popup';
  el.textContent = text;
  el.style.cssText = `left:${x}px;top:${y}px;--c:${color};--fs:${size}px`;
  $('#fx').appendChild(el);
  setTimeout(() => el.remove(), 1200);
}
function quake() {
  if (Kit.reducedMotion) return;
  const b = $('#board');
  b.classList.remove('quake'); void b.offsetWidth; b.classList.add('quake');
}

// Combo-Wörter stehen in i18n/*.json als combo.2 … combo.10
const COMBO_MAX = 10;
const COMBO_COLORS = ['#fff', '#fff', '#a6f08a', '#7ce0ff', '#ffd23f', '#ff8fc7', '#c9a6ff', '#ff9f5a', '#7ce0ff', '#ffd23f', '#ff8fc7'];
function bumpCombo(c) { // c: Feldmitte aus cellCenter
  const now = performance.now();
  G.combo = now - G.lastPlace < 9000 ? G.combo + 1 : 1;
  G.lastPlace = now;
  G.bestCombo = Math.max(G.bestCombo, G.combo);
  const el = $('#combo');
  if (G.combo >= 2 && !G.tutorial) { // im Ersten Flug kein Combo-Schild: eins nach dem anderen
    const k = Math.min(G.combo, COMBO_MAX);
    popup(t(`combo.${k}`), c.x, c.y - c.w * 0.3, { color: COMBO_COLORS[k], size: 20 + Math.min(G.combo, 8) * 2 });
    sfx.combo(G.combo);
    el.textContent = t('combo.label', { n: G.combo });
    el.classList.add('show');
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
    if (G.combo >= 4) burst(c.x, c.y, 6 + G.combo, SPARK_COLORS, { spread: c.w * 1.8, size: 16 });
  }
  clearTimeout(G.comboT);
  G.comboT = setTimeout(() => el.classList.remove('show'), 9000);
}
function breakCombo() {
  G.combo = 0;
  $('#combo').classList.remove('show');
}

function milestone(info) {
  const count = info.gl.length - info.conflict.size;
  const half = Math.ceil(G.n / 2);
  let text = null;
  if (count === G.n - 1 && !G.milestones.has('last')) { G.milestones.add('last'); text = t('fx.last'); }
  else if (count === half && G.n >= 6 && !G.milestones.has('half')) { G.milestones.add('half'); text = t('fx.half'); }
  if (text) {
    setTimeout(() => {
      const b = $('#board').getBoundingClientRect();
      popup(text, b.left + b.width / 2, b.top + b.height / 2, { color: '#ffd23f', size: 34 });
      sfx.milestone();
      burst(b.left + b.width / 2, b.top + b.height / 2, 14, SPARK_COLORS, { spread: 120, size: 18 });
    }, 350);
  }
}

// Gelegentlich macht ein Schirm einen Freudenhüpfer
setInterval(() => {
  if (currentScreen !== 'game' || G.done || !G.cells || document.hidden || isResting()) return;
  const ws = G.cellEls.map((el) => el.querySelector('.g-wrap:not(.leave)')).filter((g) => g && !g.parentElement.classList.contains('conflict'));
  if (!ws.length) return;
  const g = ws[Math.floor(Math.random() * ws.length)];
  g.classList.remove('noanim'); g.style.animation = 'none';
  g.classList.add('happy');
  setTimeout(() => g.classList.remove('happy'), 700);
}, 3200);

function puff(i) {
  const el = G.cellEls[i];
  const p = document.createElement('div');
  p.className = 'puff';
  p.innerHTML = Array.from({ length: 6 }, (_, k) => {
    const a = (k / 6) * Math.PI * 2 + Math.random();
    return `<i style="--px:${Math.cos(a) * 70}%;--py:${Math.sin(a) * 50 + 20}%;animation-delay:${0.25 + Math.random() * 0.08}s"></i>`;
  }).join('');
  el.appendChild(p);
  setTimeout(() => p.remove(), 1000);
}

function ripple(i) {
  // Thermik-Welle über Reihe, Spalte und Zone.
  // Erst alle Felder zurücksetzen, dann ein einziges Mal neu layouten und alle starten:
  // Ein Layout pro Feld (früher bis zu 27 hintereinander) hat den Tipp spürbar ruckeln lassen.
  const n = G.n, r = (i / n) | 0, c = i % n, rg = G.regions[i];
  const els = [];
  for (let j = 0; j < n * n; j++) {
    const jr = (j / n) | 0, jc = j % n;
    if (j === i || !(jr === r || jc === c || G.regions[j] === rg)) continue;
    const el = G.cellEls[j];
    const dist = Math.max(Math.abs(jr - r), Math.abs(jc - c));
    el.classList.remove('flash');
    el.style.setProperty('--d', `${0.12 + dist * 0.045}s`);
    els.push(el);
  }
  if (!els.length) return;
  void els[0].offsetWidth;
  // Jedes Feld räumt seine Welle selbst weg. Kein gemeinsamer Timer: Der würde bei zwei Wellen kurz
  // hintereinander die Felder der ersten mit „flash“ liegen lassen, und die blitzen dann beim nächsten
  // Wechsel ihres ::after (z.B. automatisches ×) erneut weiß auf.
  for (const el of els) {
    el.classList.add('flash');
    clearTimeout(el.flashT);
    el.flashT = setTimeout(() => el.classList.remove('flash'), 1200);
  }
}

// Einfach tippen: × setzen oder entfernen (ein Schirm wird entfernt).
// Doppelt tippen: Schirm setzen, egal was vorher dort war.
// Gemütliche Finger: Wer neu ist, darf sich auf einem leeren Feld (auch mit ×) mit dem zweiten Tippen 1,2 s Zeit lassen. Wer das einmal
// braucht, behält es (store.slowTap), alle anderen bekommen nach den ersten Landungen die knappe Grenze:
// So nimmt schnelles Aufheben eines × bei Geübten weiter das × weg.
const DOUBLE_TAP_MS = 320, SLOW_TAP_MS = 1200, SLOW_TAP_FLIGHTS = 10;
let lastTap = { i: -1, t: 0, before: 0 };
function isDoubleTap(i, now) {
  if (lastTap.i !== i) return false;
  const gap = now - lastTap.t;
  if (gap < DOUBLE_TAP_MS) return true;
  if (gap >= SLOW_TAP_MS || lastTap.before === 2 || !(store.slowTap || solvedTotal() < SLOW_TAP_FLIGHTS)) return false;
  if (analyze().blocked[i]) return false; // dort ginge kein Schirm: Der Spieler nimmt wohl nur sein × zurück
  if (G.solution[(i / G.n) | 0] === i % G.n) store.slowTap = true; // nur merken, wenn der Schirm dort wirklich hingehört
  return true;
}
function tapCell(i) {
  if (G.done) return;
  if (G.tutorial) return introTap(i, 'tap');
  const now = performance.now();
  if (isDoubleTap(i, now)) {
    // Wirkung des ersten Tipps zurücknehmen und stattdessen einen Schirm setzen
    const before = lastTap.before;
    lastTap = { i: -1, t: 0, before: 0 };
    toggles.length = 0;
    if (G.mods.wolkenflug && before === 0) pushHistory(); // der erste Tipp hat hier nichts verändert
    G.cells[i] = before;
    if (before === 2) { G.history.pop(); render(); saveProgress(); } // nichts geändert -> kein Rückgängig-Schritt
    else setCells([[i, 2]]);
    return;
  }
  const v = G.cells[i];
  lastTap = { i, t: now, before: v };
  if (G.mods.wolkenflug) {
    // Wolkenflug: keine Kreuze. Einfaches Tippen entfernt nur Schirme.
    if (v === 2) { pushHistory(); setCells([[i, 0]]); }
    return;
  }
  pushHistory();
  setCells([[i, v === 1 ? 0 : v === 2 ? 0 : 1]]);
  if (v !== 2) noteToggle(i, now);
  if (v === 0) noteSingle();
}
// Der Erste Flug zeigt nur das Tippen. Wer danach viele × einzeln setzt, erfährt einmal, dass Wischen schneller geht.
const SINGLES = 6;
let singles = 0;
function noteSingle() {
  if (store.swiped || solvedTotal() > SLOW_TAP_FLIGHTS || ++singles < SINGLES) return;
  store.swiped = true;
  toast(`${t('help.swipe')}: ${t('help.swipeDesc')}`, 'good');
}

// Erster Flug: Jeder Zug bekommt eine Antwort (introMove in js/tutorial.js), nichts kann schiefgehen.
let introLast = { i: -1, t: 0 };
let introDblT = null;
function introTap(i, kind) {
  const now = performance.now();
  if (kind === 'tap' && introLast.i === i && now - introLast.t < DOUBLE_TAP_MS) kind = 'glider';
  introLast = { i, t: now };
  coach.hideHand();
  clearTimeout(introDblT);
  const v = G.cells[i], move = introMove(G.cells, i, kind);
  if (move?.set) {
    coach.unsay();
    setCells([[i, move.set]]);
    // nur ein Tipp aufs richtige Feld: kurz warten (vielleicht folgt der zweite), dann „noch einmal tippen“
    if (move.set === 1 && isSolution(i)) introDblT = setTimeout(() => { if (G.cells[i] === 1) coach.say('tut.double', 6000); }, DOUBLE_TAP_MS + 130);
    return;
  }
  coach.planHand(1200);
  // Erster Zug daneben: Die Regeln kennt noch keiner, also die Bitte wiederholen statt einen Grund zu nennen
  if (coach.step === 1) { coach.again(); sfx.nope(); return; }
  if (v === 2) { hop(i); return; }
  if (move?.why) { // Schirm passt hier nicht: Grund nennen, der Schirm im Weg meldet sich
    coach.say(move.why === 'dead' ? 'tut.dead' : `conflict.${move.why}`, 3200);
    sfx.nope(); vibe([20, 30, 20]); quake();
    if (move.by != null) hop(move.by);
  } else sfx.nope();
}
function introPaint(i) {
  if (introMove(G.cells, i, 'paint')?.set) { coach.hideHand(); coach.unsay(); setCells([[i, 1]]); }
}
function hop(i) {
  const g = G.cellEls[i].querySelector('.g-wrap:not(.leave)');
  if (!g) return;
  g.classList.remove('noanim'); g.style.animation = 'none';
  g.classList.remove('happy'); void g.offsetWidth; g.classList.add('happy');
  setTimeout(() => g.classList.remove('happy'), 700);
}

// Wer in den ersten Rätseln ein Feld immer wieder zwischen leer und × umschaltet, sucht wohl den Schirm:
// dreimal im selben Feld innerhalb von 3 s → kurzer Hinweis (höchstens einmal pro Rätsel)
const toggles = []; // Zeitpunkte der letzten Umschaltungen im Feld toggles.i
function noteToggle(i, now) {
  if (G.dtHint || G.tutorial || solvedTotal() >= 5) return; // im Ersten Flug erklärt das die Blase
  if (toggles.i !== i) { toggles.length = 0; toggles.i = i; }
  toggles.push(now);
  while (toggles.length && now - toggles[0] > 3000) toggles.shift();
  if (toggles.length >= 3) {
    G.dtHint = true; toggles.length = 0;
    toast(t('toast.doubleTapHint'), 'good');
  }
}

function undo() {
  if (G.done) return;
  const prev = G.history.pop();
  if (!prev) { toast(t('toast.nothingToUndo')); return; }
  const changes = [];
  for (let i = 0; i < prev.length; i++) if (prev[i] !== G.cells[i]) changes.push([i, prev[i]]);
  setCells(changes, { sound: false });
  sfx.undo(); vibe(8);
  bumpTool('undo', 'spin');
}

function resetBoard() {
  if (G.done) return;
  if (!G.cells.some((v) => v)) return;
  pushHistory();
  const changes = [];
  for (let i = 0; i < G.cells.length; i++) if (G.cells[i]) changes.push([i, 0]);
  setCells(changes, { sound: false });
  sfx.remove(); vibe(15);
  bumpTool('reset', 'spin');
  toast(t('toast.cleared'));
}

function bumpTool(action, cls) {
  const b = $(`.tool[data-action="${action}"]`);
  b.classList.remove(cls); void b.offsetWidth; b.classList.add(cls);
}

// ---------- Tipps (über den Logik-Löser) ----------
let hintBusy = false;

// Gratis-Tipp mit Wartezeit (Kit-Vorlage „gratis mit Wartezeit“): Nur in der App mit Werbung gibt es eine
// Wartezeit, dazwischen kann man einen Tipp gegen ein Video holen. Im Browser und nach „Werbung entfernen“
// ist wait() immer 0, dann bleiben Tipps frei wie bisher. Die Zeit ist in der Werft je App einstellbar.
const hintCd = Kit.rewards.cooldown('hint', 3 * 60 * 1000);
const HINT_VIDEO_MAX = 3; // Video-Tipps pro Rätsel
// Wartezeit gilt nur im freien Spiel ohne Zeitlimit, nicht im Ersten Flug und erst ab dem 6. Rätsel
const hintCdActive = () => G.mode === 'free' && !G.tutorial && !G.mods.gegenwind && solvedTotal() >= 5;
// Ring an der Glühbirne nur, wo die Wartezeit gilt (CSS blendet ihn sonst aus)
function syncHintCd() { $('#screen-game').classList.toggle('hint-cd', hintCdActive()); }
hintCd.ring($('.tool-hint .hint-ico'));

// Klick auf den Tipp-Knopf: gratis, wenn bereit (startet die Wartezeit neu), sonst Warte-Dialog
async function requestHint() {
  if (G.done || !G.cells || hintBusy || G.mods.ohnetipps || !hintCdActive()) return hint();
  if (!hintCd.wait()) { await hintCd.take(); return hint(); }
  openHintWait();
}

let hintWaitT = null;
function openHintWait() {
  sfx.click();
  updateHintWait();
  openModal('#modal-hintwait');
}
function closeHintWait() {
  clearTimeout(hintWaitT); hintWaitT = null;
  if ($('#modal-hintwait').classList.contains('show')) closeModal('#modal-hintwait');
}
// Restzeit live: nur zur nächsten vollen Sekunde wecken
function updateHintWait() {
  clearTimeout(hintWaitT);
  const w = hintCd.wait();
  const watch = $('#hintwait-watch');
  if (!w) { // fertig gewartet: der Knopf gibt den Tipp gratis
    $('#hintwait-title').textContent = t('tools.hint');
    watch.hidden = false;
    $('#hintwait-watch-text').textContent = t('tools.hint');
    watch.dataset.free = '1';
    return;
  }
  $('#hintwait-title').textContent = t('reward.hint.wait', { time: hintCd.label() });
  watch.hidden = G.videoHints >= HINT_VIDEO_MAX;
  $('#hintwait-watch-text').textContent = t('reward.hint.watch');
  delete watch.dataset.free;
  hintWaitT = setTimeout(updateHintWait, (w % 1000) || 1000);
}
let watchBusy = false;
async function hintWatch() {
  if (watchBusy) return;
  if (!hintCd.wait()) { closeHintWait(); await hintCd.take(); return hint(); }
  if (G.videoHints >= HINT_VIDEO_MAX) return;
  watchBusy = true;
  try {
    const { granted } = await Kit.rewards.offer('hint'); // setzt die Gratis-Wartezeit nicht zurück
    if (!granted) return;
    G.videoHints++;
    closeHintWait();
    hint(); // speichert auch videoHints
  } finally { watchBusy = false; }
}
Kit.on('lang', () => { if ($('#modal-hintwait').classList.contains('show')) updateHintWait(); });
function clearHighlights() {
  G.cellEls.forEach((el) => el.classList.remove('hint', 'hint-soft'));
}
function highlight(cells, soft = []) {
  clearHighlights();
  hintBusy = true;
  setTimeout(() => (hintBusy = false), 950);
  for (const i of soft) G.cellEls[i].classList.add('hint-soft');
  for (const i of cells) G.cellEls[i].classList.add('hint');
  // die Markierung bleibt, bis man den Tipp wegdrückt
}

// Jede Sprache hat eigene Sätze je Einheit (row/col/zone), damit die Grammatik stimmt
function explain(step) {
  const u = step.units[0];
  switch (step.tech) {
    case 1: return t(`hint.single.${u.kind}`);
    case 2: return u.kind === 'zone' ? t(`hint.zoneInLine.${step.target.kind}`) : t(`hint.lineInZone.${u.kind}`);
    case 3: return t(`hint.block.${u.kind}`);
    case 4: return t('hint.group', { k: step.k, from: t(`hint.units.${step.from}`), to: t(`hint.units.${step.to}`) });
    case 5: return t(`hint.probe.${u.kind}`);
  }
  return '';
}

function hint() {
  if (G.done || !G.cells || hintBusy || G.mods.ohnetipps) return;
  const { n, cells, solution } = G;
  G.hints++;
  sfx.hint(); vibe(10);
  bumpTool('hint', 'wiggle');
  const isSol = (i) => solution[(i / n) | 0] === i % n;

  // 1) Fehler finden
  const wrongG = [...cells.keys()].filter((i) => cells[i] === 2 && !isSol(i));
  if (wrongG.length) {
    pushHistory();
    highlight([wrongG[0]]);
    toast(t('hint.wrongGlider'), '', { sticky: true });
    later(() => setCells([[wrongG[0], 0]], { sound: false }), 900);
    return saveProgress();
  }
  const wrongX = [...cells.keys()].filter((i) => cells[i] === 1 && isSol(i));
  if (wrongX.length) {
    pushHistory();
    highlight([wrongX[0]]);
    toast(t('hint.wrongX'), '', { sticky: true });
    later(() => setCells([[wrongX[0], 0]], { sound: false }), 900);
    return saveProgress();
  }

  // 2) Nächsten logischen Schritt suchen
  const st = createLogicState(n, G.regions);
  for (let i = 0; i < n * n; i++) if (cells[i] === 2) placeIn(st, i);
  for (let i = 0; i < n * n; i++) if (cells[i] === 1) st.cand[i] = 0;
  const step = nextLogicStep(st, 5);
  pushHistory();
  if (!step) {
    // Notfall: einen richtigen Schirm verraten
    const r = [...Array(n).keys()].find((r) => cells[r * n + solution[r]] !== 2);
    const i = r * n + solution[r];
    highlight([i]);
    toast(t('hint.reveal'), 'good', { sticky: true });
    later(() => setCells([[i, 2]], { hint: true }), 700);
    return saveProgress();
  }
  const soft = [...new Set(step.units.flatMap((u) => u.cells))];
  toast(explain(step), 'good', { sticky: true });
  if (step.place != null) {
    highlight([step.place], soft);
    later(() => setCells([[step.place, 2]], { hint: true }), 750);
  } else {
    highlight(step.elim, soft);
    if (!G.mods.wolkenflug) later(() => setCells(step.elim.map((i) => [i, 1])), 750);
  }
  saveProgress();
}

// ---------- Gewinnen ----------
function checkWin(info) {
  if (G.done) return;
  if (info.gl.length !== G.n || info.conflict.size) return;
  G.done = true;
  pauseTimer();
  hideToast();
  if (G.mode === 'zeitflug') return zeitflugSolved();
  if (G.tutorial) return introWon();
  if (G.key === 'tut') store.tut.done = true; // alter Erster Flug (5×5), zu Ende gespielt
  breakCombo();
  const time = Math.floor(G.elapsed);
  const errors = G.hints + G.mistakes;
  const stars = errors === 0 ? 3 : errors <= 2 ? 2 : 1;
  let record = '';
  const st = statsOf(G.diff);
  st.solved++;
  if (stars === 3) st.perfect++;
  if (st.best == null || time < st.best) { if (st.best != null) record = t('win.bestTime'); st.best = time; }
  // Punkte
  const base = XP_BASE[G.diff];
  const mult = stars === 3 ? 2 : stars === 2 ? 1.4 : 1;
  const comboBonus = G.bestCombo >= 2 ? G.bestCombo * 5 : 0;
  const modBonus = MODS.reduce((a, m) => a + (G.mods[m.key] ? m.bonus : 0), 0);
  const storm = G.storm;
  const won = earn(Math.round((base * mult + comboBonus) * (1 + modBonus)) * (storm ? STORM_FACTOR : 1)), { gain, xpBefore } = won;
  delete store.current[G.key];
  countStorm(G.diff);
  syncStorm(); // der Himmel reißt auf
  const pilot = draw(store.crew, solvedTotal());
  save();
  celebrate(stars, time, record, { gain, xpBefore, comboBonus, mult, modBonus, pilot, storm, won });
}

// Erster Flug geschafft: erste Landung, der erste Pilot kommt dazu. Zählt nicht in die Statistik von „Leicht“
// (15 Sekunden auf 4×4 wären dort eine unschlagbare Bestzeit und machten Gegenwind unfair).
function introWon() {
  G.tutorial = false;
  // Wer schon Landungen hat und den Flug aus den Regeln wiederholt, bekommt nichts doppelt
  const again = solvedTotal() > 0, time = Math.floor(G.elapsed), xpBefore = store.xp || 0;
  store.tut.done = true;
  if (!again) store.tut.won = true;
  const won = earn(again ? 0 : XP_BASE.leicht * 2), gain = won.gain;
  delete store.current.tut;
  const pilot = again ? null : draw(store.crew, solvedTotal());
  save();
  if (!again) { tutEvent('neu-win'); tutEvent(`neu-win-${time <= 40 ? 'bis40s' : time <= 90 ? 'bis90s' : 'langsam'}`); }
  breakCombo();
  celebrate(3, time, '', { gain, xpBefore, comboBonus: 0, mult: 1, modBonus: 0, intro: true, pilot, won });
}

// ---------- Gegenwind & Zeitflug ----------
function timeUp() {
  pauseTimer(); // speichert die abgelaufene Zeit mit
  G.done = true;
  breakCombo();
  clearHighlights();
  if (G.mode === 'zeitflug') return zeitflugEnd();
  sfx.bad(); vibe([40, 60, 40]);
  quake();
  openModal('#modal-wind');
}
// Titel und Untertitel des laufenden Flugs in der aktuellen Sprache
function gameHeader() {
  if (G.mode === 'zeitflug') {
    return { title: t('zeitflug.name'), sub: G.run?.solved ? t('zeitflug.done', { n: G.run.solved }) : t('zeitflug.sub') };
  }
  if (G.tutorial) return { title: 'Thermikdoku', sub: '' };
  return { title: diffName(G.diff), sub: t('game.flightNo', { n: G.flightNo || 1 }) };
}
function updateGameSub() {
  const { title, sub } = gameHeader();
  const icons = MODS.filter((m) => G.mods[m.key]).map((m) => m.icon).join('');
  $('#storm-sign').hidden = !G.storm;
  $('#storm-text').textContent = `${t('storm.name')} · ${t('storm.double')}`;
  $('#game-title').innerHTML = title + (icons ? ` <span class="title-mods" title="${t('game.extras')}">${icons}</span>` : '');
  $('#game-sub').textContent = `${G.n}×${G.n} · ` + sub;
}
function windRetry(keepWind) {
  closeModal('#modal-wind');
  const cur = store.current[G.key];
  if (keepWind) {
    G.cells.fill(0); G.history = []; G.elapsed = 0; G.milestones = new Set();
    if (cur) { cur.cells = null; cur.elapsed = 0; }
  } else {
    G.mods = { ...G.mods, gegenwind: false };
    if (cur) cur.mods = G.mods;
    updateGameSub();
    syncHintCd(); // ohne Zeitlimit gilt wieder die Tipp-Wartezeit
  }
  G.done = false;
  render();
  saveProgress();
  resumeTimer();
}

function zeitflugSolved() {
  const run = G.run;
  run.solved++;
  run.hints += G.hints;
  run.elapsed = G.elapsed;
  run.bestCombo = G.bestCombo;
  sfx.win(); vibe([20, 40, 20]);
  const br = $('#board').getBoundingClientRect();
  burst(br.left + br.width / 2, br.top + br.height / 2, 18, SPARK_COLORS, { spread: br.width * 0.6, size: 20 });
  popup(t('zeitflug.popup', { n: run.solved }), br.left + br.width / 2, br.top + br.height / 2, { color: '#ffd23f', size: 32 });
  $('#board').classList.add('won');
  setTimeout(() => { if (G.run === run && currentScreen === 'game') startGame({ mode: 'zeitflug' }); }, 900);
}
function zeitflugEnd() {
  const run = G.run;
  run.elapsed = ZEITFLUG_SECONDS;
  run.hints += G.hints;
  const solved = run.solved;
  const zf = store.zeitflug;
  zf.runs++;
  let record = '';
  if (solved > zf.best) { if (zf.best) record = t('win.newRecord'); zf.best = solved; }
  const stars = solved >= 9 ? 3 : solved >= 6 ? 2 : solved >= 3 ? 1 : 0;
  if (stars > 0) Kit.stats.win(); // Zeitflug zählt erst mit mindestens einem Stern als Sieg; sofort, nicht erst mit dem Dialog
  const comboBonus = run.bestCombo >= 2 ? run.bestCombo * 5 : 0;
  const won = earn(solved * ZEITFLUG_XP + comboBonus), { gain, xpBefore } = won;
  save();
  sfx.win();
  setTimeout(confetti, 200);
  const xp = { gain, xpBefore, comboBonus, mult: 1, modBonus: 0, won }, show = () => showWin(stars, solved, record, xp);
  setTimeout(() => (chestWaits(xp) ? showPrizes(takeChest(), show) : show()), 700); // die wartende Truhe, wie in celebrate
}

function celebrate(stars, time, record, xp) {
  Kit.stats.win(); // Rätsel gelöst: sofort zählen, nicht erst mit dem Dialog
  sfx.win(); vibe([20, 60, 20, 60, 40]);
  // Die Feier beginnt ein Bild später: So zeigt das erste Bild nur den gelandeten Schirm, und Blitz,
  // Funken und Welle kommen nicht in derselben Rechenrunde wie der Tipp (gemessen: der größte Hänger).
  // Die Zeitpunkte unten (650/900/1700 ms) laufen davon unabhängig ab Tipp.
  requestAnimationFrame(() => requestAnimationFrame(celebrateStart));
  if (!Kit.reducedMotion) setTimeout(liftOff, 650);
  if (!xp.pilot) setTimeout(confetti, 900); // sonst feiert gleich das Paket
  if (xp.pilot) partyImages(xp.pilot);
  // Erst das Tier, dann die Endkarte; die Schmuck-Truhe kommt dort, wenn der Punktebalken voll läuft (showRankUp).
  // chestWaits: eine Truhe, die beim letzten Mal nicht geöffnet wurde (App geschlossen), geht hier auf.
  const show = () => showWin(stars, time, record, xp);
  setTimeout(() => (xp.pilot ? showParty(xp.pilot, show) : chestWaits(xp) ? showPrizes(takeChest(), show) : show()), 1700);
}
// Zonenfarbe (#rrggbb) heller und kräftiger, wie filter: brightness(1.3) saturate(1.4), nur vorab gerechnet.
// Nachts samt Schleier der Felder (--dim in style.css: 12 % von 20, 28, 58), sonst wird die Welle blass.
function waveColor(hex) {
  const dim = document.documentElement.dataset.daytime === 'nacht' ? 0.12 : 0;
  const v = [1, 3, 5].map((i, k) => Math.min(255, (parseInt(hex.slice(i, i + 2), 16) * (1 - dim) + [20, 28, 58][k] * dim) * 1.3));
  const grey = v[0] * 0.213 + v[1] * 0.715 + v[2] * 0.072;
  return `rgb(${v.map((x) => Math.round(Math.max(0, Math.min(255, grey + (x - grey) * 1.4)))).join(' ')})`;
}
function celebrateStart() {
  const board = $('#board');
  // Kein weißer Blitz über den ganzen Bildschirm mehr: Auf schwächeren Handys hing er sichtbar nach
  // (eine zusätzliche bildschirmgroße Ebene genau im teuersten Moment). Funken, Welle und Konfetti bleiben.
  const br = board.getBoundingClientRect();
  burst(br.left + br.width / 2, br.top + br.height / 2, 24, SPARK_COLORS, { spread: br.width * 0.7, size: 22 });
  // Welle über das Brett
  const n = G.n, glow = G.colors.map(waveColor), els = G.cellEls;
  els.forEach((el, i) => {
    const r = (i / n) | 0, c = i % n;
    el.style.setProperty('--d', `${(r + c) * 0.04}s`);
    el.style.setProperty('--rw', glow[G.regions[i]]);
    el.classList.add('wave');
  });
  setTimeout(() => els.forEach((el) => el.classList.remove('wave')), (2 * n - 2) * 40 + 750); // Welle vorbei: Ebenen freigeben
  board.classList.add('won');
}
// Schirme heben ab (bei reduzierten Animationen bleiben sie sitzen).
// Erst alle Positionen messen, dann alles auf einmal schreiben: Messen nach jedem Einhängen
// würde pro Schirm ein Layout erzwingen.
function liftOff() {
  if (!G.done || currentScreen !== 'game') return;
  const n = G.n;
  const items = [];
  G.cellEls.forEach((el, i) => {
    if (G.cells[i] !== 2) return;
    const g = el.querySelector('.g-wrap');
    if (g) items.push({ i, g, rect: g.getBoundingClientRect() });
  });
  const frag = document.createDocumentFragment(), flies = [];
  for (const { i, g, rect } of items) {
    const fly = document.createElement('div');
    fly.className = 'fly';
    fly.style.cssText = `left:${rect.left}px;top:${rect.top}px;width:${rect.width}px;height:${rect.height}px;--ld:${((i / n) | 0) * 0.09}s;--lx:${(Math.random() - 0.5) * 60}vw;--lr:${(Math.random() - 0.5) * 50}deg`;
    fly.innerHTML = gliderHTML(G.regions[i]);
    frag.appendChild(fly); flies.push(fly);
    g.style.visibility = 'hidden';
  }
  $('#fx').appendChild(frag);
  setTimeout(() => flies.forEach((f) => f.remove()), 3000);
}

// Konfetti auf einer Zeichenfläche statt als Einzelteile (26.12.2026): Als HTML war jedes Teil eine eigene Ebene, in der
// Truhen-Party rund 230 auf einmal. Das Zusammensetzen kostete die Android-App je Bild mehr Zeit, als sie hat (siehe
// NOTES.md). Jetzt wird jedes Teil einmal in ein Sammelbild gezeichnet und pro Bild nur von dort kopiert. Bewegung wie
// vorher im CSS: gerade fallen und drehen (--dur, --dl, --rot), dazu 1,3 s hin und her schaukeln.
const CONFETTI_COLS = ['#ff5a4e', '#ffd23f', '#3d8bff', '#ff8fc7', '#36c97a', '#8a4dff', '#7ce0ff'];
const CELL = 64; // Kästchen im Sammelbild (größtes Teil: 56 px)
const confettiImgs = new Map();
const confettiImg = (src) => {
  if (!confettiImgs.has(src)) { const im = new Image(); im.src = src; confettiImgs.set(src, im.decode().then(() => im, () => null)); }
  return confettiImgs.get(src);
};
let STAR_PATH = null;
const confettiRuns = [];
let confettiCv = null, confettiRaf = 0;
function confetti(amount = 54) {
  amount = Math.round(amount * Kit.motion);
  if (!amount) return;
  const parts = [];
  for (let k = 0; k < amount; k++) {
    const kind = k % 5 === 0 ? 'glider' : k % 3 === 0 ? 'star' : 'piece';
    const size = kind === 'glider' ? 34 + Math.random() * 22 : kind === 'star' ? 16 + Math.random() * 12 : 9 + Math.random() * 8;
    parts.push({ kind, w: size, h: kind === 'piece' ? size * 0.6 : size, x: Math.random(), dur: (2.6 + Math.random() * 2.6) * 1000, dl: Math.random() * 900,
      rot: (Math.random() - 0.5) * 4 * Math.PI, col: CONFETTI_COLS[k % CONFETTI_COLS.length], src: kind === 'glider' ? sprite(k) : '' });
  }
  const run = { parts, t0: performance.now(), atlas: null };
  confettiRuns.push(run);
  // Die Schirm-Bilder sind längst geladen (Himmel, Crew), decode() kommt darum sofort zurück
  Promise.all(parts.map((p) => p.src ? confettiImg(p.src) : null)).then((imgs) => { run.atlas = confettiAtlas(parts, imgs); confettiStart(); });
}
// Alle Teile eines Regens einmal in ein Sammelbild zeichnen, genau so groß und mit denselben Linien wie zuvor als HTML
function confettiAtlas(parts, imgs) {
  const dpr = Math.min(devicePixelRatio || 1, 3), cols = Math.ceil(Math.sqrt(parts.length)), cv = document.createElement('canvas');
  cv.width = cols * CELL * dpr; cv.height = Math.ceil(parts.length / cols) * CELL * dpr;
  const g = cv.getContext('2d'), ink = getComputedStyle(document.documentElement).getPropertyValue('--ink').trim() || '#2b3a55';
  STAR_PATH ||= new Path2D($('#i-star path').getAttribute('d'));
  parts.forEach((p, k) => {
    p.sx = (k % cols) * CELL * dpr; p.sy = Math.floor(k / cols) * CELL * dpr; p.sd = CELL * dpr;
    g.setTransform(dpr, 0, 0, dpr, p.sx + (CELL / 2) * dpr, p.sy + (CELL / 2) * dpr); // Ursprung: Mitte des Kästchens
    if (p.kind === 'glider') { if (imgs[k]) g.drawImage(imgs[k], -p.w / 2, -p.h / 2, p.w, p.h); return; }
    g.fillStyle = p.col; g.strokeStyle = ink;
    if (p.kind === 'piece') { // Kästchen mit 2 px Rand innen und runden Ecken
      g.beginPath(); g.roundRect(-p.w / 2, -p.h / 2, p.w, p.h, Math.min(4, p.h / 2)); g.fillStyle = ink; g.fill();
      g.beginPath(); g.roundRect(-p.w / 2 + 2, -p.h / 2 + 2, p.w - 4, Math.max(0, p.h - 4), 2); g.fillStyle = p.col; g.fill();
    } else { // Stern: 24er-Form, Linie 2,5 zuerst, Füllung darüber
      const f = p.w / 24; g.scale(f, f); g.translate(-12, -12); g.lineWidth = 2.5; g.miterLimit = 4; g.stroke(STAR_PATH); g.fill(STAR_PATH);
    }
  });
  return cv;
}
function confettiStart() {
  if (!confettiCv) {
    confettiCv = document.createElement('canvas'); confettiCv.className = 'confetti-cv'; confettiCv.setAttribute('aria-hidden', 'true');
    $('#fx').appendChild(confettiCv);
  }
  const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(innerWidth * dpr), h = Math.round(innerHeight * dpr);
  if (confettiCv.width !== w || confettiCv.height !== h) { confettiCv.width = w; confettiCv.height = h; }
  confettiCv.hidden = false;
  if (!confettiRaf) confettiRaf = requestAnimationFrame(confettiDraw);
}
const easeInOut = (x) => x * x * (3 - 2 * x); // nah an ease-in-out
function confettiDraw(now) {
  confettiRaf = 0;
  const g = confettiCv.getContext('2d'), dpr = confettiCv.width / innerWidth, W = innerWidth, H = innerHeight;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, confettiCv.width, confettiCv.height);
  for (let r = confettiRuns.length - 1; r >= 0; r--) if (now - confettiRuns[r].t0 > 6500) confettiRuns.splice(r, 1);
  for (const run of confettiRuns) {
    if (!run.atlas) continue;
    const t = now - run.t0;
    // Schaukeln: 1,3 s hin, 1,3 s zurück, von −20 px/−15° bis +20 px/+15°
    const ph = (t / 1300) % 2, sw = easeInOut(ph < 1 ? ph : 2 - ph) * 2 - 1, cs = Math.cos(sw * 0.2618), sn = Math.sin(sw * 0.2618);
    for (const p of run.parts) {
      const f = Math.min(1, Math.max(0, (t - p.dl) / p.dur));
      if (f >= 1) continue; // unten angekommen
      const a = p.rot * f, ca = Math.cos(a), sa = Math.sin(a);
      // wie im CSS: fallen · drehen · schaukeln (verschieben, dann kippen)
      const cx = p.x * W + p.w / 2 + ca * sw * 20, cy = -50 + p.h / 2 + f * (H + 100) + sa * sw * 20;
      const m11 = ca * cs - sa * sn, m12 = sa * cs + ca * sn;
      g.setTransform(m11 * dpr, m12 * dpr, -m12 * dpr, m11 * dpr, cx * dpr, cy * dpr);
      g.drawImage(run.atlas, p.sx, p.sy, p.sd, p.sd, -CELL / 2, -CELL / 2, CELL, CELL);
    }
  }
  if (confettiRuns.length) confettiRaf = requestAnimationFrame(confettiDraw);
  else confettiCv.hidden = true; // leere Fläche kostet sonst weiter eine Ebene
}

const WIN_TITLES = 6; // win.title.0 … win.title.5 in i18n/*.json
function countUp(el, to, { dur = 900, fmt = (v) => v, tick = true } = {}) {
  const t0 = performance.now();
  // Ticks bei jedem Zwölftel des Endwerts. Die Zeiten folgen derselben Kurve wie die Zahl
  // (1 − (1 − p)³) und werden vorab auf der Audio-Uhr geplant, damit sie nicht mit den Bildern schwanken.
  if (tick && to > 0) {
    const n = Math.min(12, to), times = [];
    for (let k = 1; k <= n; k++) times.push((1 - Math.cbrt(1 - k / n)) * dur / 1000);
    sfx.ticks(times);
  }
  // Text nur setzen, wenn sich die Anzeige ändert: Jeder neue Text kostet ein Layout des Gewinnfensters
  let shown = null;
  function step(t) {
    const p = Math.min(1, (t - t0) / dur);
    const s = String(fmt(Math.round(to * (1 - Math.pow(1 - p, 3)))));
    if (s !== shown) { el.textContent = s; shown = s; }
    if (p < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
  // Endwert garantiert setzen, auch wenn keine Bilder gezeichnet werden
  setTimeout(() => { el.textContent = fmt(to); }, dur + 100);
}

// Füllstand als scaleX (siehe .xp-bar i in style.css), nie ganz 0
function setRankBar(fill, frac, instant = false) {
  const tf = `scaleX(${Math.max(0.001, frac)})`;
  if (instant) { fill.style.transition = 'none'; fill.style.transform = tf; void fill.offsetWidth; fill.style.transition = ''; }
  else fill.style.transform = tf;
}

function showWin(stars, time, record, xp) {
  const zf = G.mode === 'zeitflug';
  $('#win-time-label').textContent = zf ? t('win.solved') : t('win.time');
  $('#win-record-label').textContent = zf ? t('win.record') : t('win.bestCombo');
  if (zf) {
    $('#win-title').textContent = t('win.timeUp');
    $('#win-hints').textContent = G.run.hints;
    $('#win-combo').textContent = store.zeitflug.best;
  }
  else $('#win-title').textContent = stars === 3 ? t(`win.title.${DEBUG && window.thermikDebug.winTitle != null ? window.thermikDebug.winTitle : Math.floor(Math.random() * WIN_TITLES)}`) : stars === 2 ? t('win.good') : t('win.ok');
  if (xp.storm) $('#win-title').textContent = t('storm.won');
  $('#modal-win').classList.toggle('storm-won', !!xp.storm);
  if (!zf) {
    $('#win-hints').textContent = G.hints;
    $('#win-combo').textContent = G.bestCombo >= 2 ? `×${G.bestCombo}` : '–';
  }
  $('#win-record').textContent = record;
  const nextD = giftDiff() || openDiff(G.diff);
  $('#win-next').textContent = zf ? t('win.again') : xp.intro ? t(giftDiff() ? 'gift.badge' : 'win.next') : t('win.nextDiff', { name: diffName(nextD) });
  // Gewitter fällig? Dann startet derselbe Knopf den Gewitterflug
  const storm = !zf && !xp.intro && stormDue(nextD), nextBtn = $('#modal-win [data-action="next"]');
  nextBtn.classList.toggle('btn-storm', storm);
  $('#win-next-sub').hidden = !storm;
  if (storm) $('#win-next').textContent = t('storm.name');
  $('#win-share').hidden = zf || xp.intro || G.n < 5 || !shareReady();
  renderWinCrew(xp);
  const w = xp.won;
  $$('.win-stars .star').forEach((s) => s.classList.remove('on'));
  const before = rankInfo(xp.xpBefore), after = rankInfo(xp.xpBefore + xp.gain);
  const fill = $('#win-fill');
  $('#win-rank').textContent = t('rank.line', { name: before.name, lvl: before.lvl });
  $('#win-xp').textContent = '+0';
  setRankBar(fill, before.frac, true);
  openModal('#modal-win');
  countUp($('#win-time'), time, { dur: 700, fmt: zf ? String : fmtTime, tick: false });
  sfx.stars(stars, 0.5, 0.32);
  [0, 1, 2].forEach((i) => {
    if (i >= stars) return;
    setTimeout(() => {
      const st = $(`.win-stars .star[data-i="${i}"]`);
      st.classList.add('on'); vibe(15);
      const r = st.getBoundingClientRect();
      burst(r.left + r.width / 2, r.top + r.height / 2, 10, ['#ffd23f', '#fff', '#ffe37a'], { spread: 60, size: 14 });
    }, 500 + i * 320);
  });
  // Punkte hochzählen und Balken füllen
  setTimeout(() => {
    countUp($('#win-xp'), xp.gain, { dur: 1000, fmt: (v) => `+${fmtNum(v)}` });
    if (after.lvl > before.lvl) {
      setRankBar(fill, 1);
      setTimeout(() => {
        setRankBar(fill, 0, true);
        setRankBar(fill, after.frac);
        $('#win-rank').textContent = t('rank.line', { name: after.name, lvl: after.lvl });
        showRankUp(after, w?.up);
      }, 750);
    } else setRankBar(fill, after.frac);
  }, 500 + stars * 320 + 200);
  // Bewertung im Play Store: erst wenn der Gewinn-Dialog steht (Sterne und Punkte durchgezählt).
  // Zeitflug zählt nur mit mindestens einem Stern als Erfolg. Ob gefragt wird, entscheidet das Kit.
  // Gefragt wird erst ab dem dritten gelösten Rätsel (nie nach dem Ersten Flug). Den Sieg selbst zählt
  // Kit.stats.win() schon beim Lösen (celebrate bzw. Ende des Zeitflugs), nicht hier.
  // Werbepause (nur App), solange das Ergebnis steht und Sterne und Punkte durchgezählt sind: „Weiter“ startet danach sofort.
  // Nach dem Ersten Flug gibt es nie Werbung. Kommt eine Beförderung, bleibt ihr etwas mehr Zeit.
  if (!$('#modal-win .win-card').classList.contains('first')) Kit.ads.result('level-done', {
    panel: '#modal-win .win-card', next: '#modal-win [data-action="next"]', slot: '#win-offer',
    settle: 500 + stars * 320 + 200 + 1100 + (after.lvl > before.lvl ? 2400 : 0),
  });
  const mayAsk = solvedTotal() >= 3;
  if (mayAsk && (!zf || stars > 0)) setTimeout(() => {
    if ($('#modal-win').classList.contains('show')) Kit.review.moment('level-won');
  }, 500 + stars * 320 + 200 + 1800);
}

// up: was die neuen Ränge gebracht haben (earn). Freischaltungen stehen gleich hier, Schmuckstücke kommen nach dem Tipp aus der Truhe.
// Reihenfolge (Wunsch 26.12.2026): erst die Tier-Truhe, dann die Endkarte, und wenn dort der Punktebalken voll läuft,
// diese Karte mit der Schmuck-Truhe. Auch wenn im selben Flug schon ein Tier kam: Nichts wird versteckt freigeschaltet.
// Wird die Truhe nicht geöffnet (App geschlossen), wartet sie in store.rang.due und geht nach dem nächsten Flug auf (chestWaits).
let rankChest = false;
const takeChest = () => { const list = openChest(store.rang); save(); return list; };
// Wartet eine ungeöffnete Truhe aus einem früheren Flug, und bringt dieser Flug kein Tier und keinen Aufstieg (sonst öffnet sie die Rang-Karte)?
const chestWaits = (xp) => store.rang.due.length > 0 && rankAt(xp.xpBefore + xp.gain).lvl === rankAt(xp.xpBefore).lvl;
function showRankUp(r, up) {
  $('#rankup-name').textContent = r.name;
  $('#rankup-lvl').textContent = t('rankup.lvl', { lvl: r.lvl });
  const fixed = up ? up.fixed : rewards(r.lvl).filter((w) => w.type === 'unlock');
  const un = $('#rankup-unlock');
  un.hidden = !fixed.length;
  if (fixed.length) un.innerHTML = t('rankup.unlocked', { list: fmtList(fixed.map(rewardName)) });
  rankChest = store.rang.due.length > 0;
  $('#rankup-tap').textContent = t(rankChest ? 'rankup.chest' : 'rankup.tap');
  const el = $('#rankup');
  el.classList.add('show'); syncBackdrop();
  sfx.levelUp(); vibe([40, 60, 40, 60, 80]);
  confetti(70);
  setTimeout(() => burst(innerWidth / 2, innerHeight / 2, 28, SPARK_COLORS, { spread: 170, size: 24 }), 300);
}

// ---------- Crew ----------
const BOX = 'assets/paket-zu.webp', BOX_OPEN = 'assets/paket-offen.webp';
// Gewinnfenster: Wer ist dazugekommen, wer kommt als Nächstes? Beim ersten Sieg sonst nur Sterne und der neue Pilot.
function renderWinCrew(xp) {
  const card = $('#modal-win .win-card'), p = xp.pilot || null;
  card.classList.toggle('first', !!xp.intro);
  card.classList.toggle('joined', !!p);
  $('#win-pilot').src = p ? pilotSrc(p) : SPRITE_HAPPY;
  if (p) {
    if (!store.crew.seen.includes(p.id)) { store.crew.seen.push(p.id); save(); } // saveSoon sichert nur ein laufendes Rätsel
  }
  const nx = nextPilot(store.crew, solvedTotal());
  $('#win-crew').hidden = !nx || G.mode === 'zeitflug';
  if (nx) $('#win-crew').innerHTML = crewNextHTML(nx);
}
// Was als Nächstes kommt, ist eine Überraschung: Paket und Balken für die Landungen bis dahin
function crewNextHTML(nx) {
  return `<img src="${BOX}" alt=""><span class="crew-next-txt"><span>${tp('crew.next', nx.left)}</span>
    <span class="crew-steps" aria-hidden="true"><i style="width:${Math.round(nx.done * 100)}%"></i></span></span>`;
}
// Neu und noch nicht angesehen (z. B. wer schon vor der Crew viele Rätsel gelöst hatte)
const crewNews = () => joined(store.crew).filter((p) => !store.crew.seen.includes(p.id));
let crewReturn = 'home';
function openCrew() { crewReturn = currentScreen === 'game' ? 'home' : currentScreen; renderCrew(); show('crew'); }
function renderCrew() {
  const here = joined(store.crew), news = new Set(crewNews().map((p) => p.id)), nx = nextPilot(store.crew, solvedTotal());
  const rest = PILOTS.filter((p) => !here.includes(p));
  $('#crew-grid').innerHTML = [HUMAN, ...here].map((p, k) => `<div class="pilot" style="--k:${k}"><img src="${pilotSrc(p)}" alt="">${news.has(p.id) ? `<span class="badge">${t('crew.new')}</span>` : ''}</div>`).join('')
    + rest.map((p, k) => `<div class="pilot locked" style="--k:${here.length + 1 + k}"><img class="shadow-pilot" src="${pilotSrc(p)}" alt=""><b>?</b></div>`).join('');
  $('#crew-hint').textContent = nx ? tp('crew.next', nx.left) : t('crew.full');
  // angesehen: „Neu“ verschwindet beim nächsten Mal
  for (const id of news) store.crew.seen.push(id);
  if (news.size) save();
}

// ---------- Paket am Schirm: ein neuer Pilot kommt dazu ----------
// Ablauf: schwebt herab (drop) → wackelt (shake) → springt auf, Tiere laufen im Lichtstrahl durch (open) → der Neue ist da (win).
// Ein Tipp springt vor zur Enthüllung, der nächste geht weiter ins Gewinnfenster.
// Bei „Animationen reduzieren“ steht gleich das Ergebnis da.
const REEL = 17;
let party = null; // { pilot, done, timers }
function partyImages(pilot) { for (const src of [BOX, BOX_OPEN, ...PILOTS.map(pilotSrc)]) { const i = new Image(); i.src = src; i.decode?.().catch(() => {}); } return pilot; }
const partyIn = (ms, fn) => party.timers.push(setTimeout(fn, ms));
function showParty(pilot, done) {
  openParty({
    color: pilot.color, hero: pilotSrc(pilot), title: t('crew.joined'),
    // Walze: erst die, die noch fehlen
    pool: () => { const pool = [pilot, ...PILOTS.filter((p) => !store.crew.order.includes(p.id))]; if (pool.length < 3) pool.push(...PILOTS.filter((p) => !pool.includes(p))); return pool.map(pilotSrc); },
    row: [HUMAN, ...joined(store.crew).filter((p) => p !== pilot)].map(pilotSrc),
  }, done);
}
// Dieselbe Truhe für alles, was herauskommen kann: prize = { color, hero, title, pool() → Bilder für die Walze, row: Bilder darunter, icon: Belohnungs-Bildchen statt Pilot, wide: mehrere Bildchen nebeneinander }
function openParty(prize, done) {
  endParty();
  party = { ...prize, done, timers: [], phase: '' };
  const el = $('#party');
  el.style.setProperty('--pc', prize.color);
  el.classList.toggle('prize', !!prize.icon); // Belohnungs-Bildchen statt Pilot: etwas kleiner in der Mitte
  el.classList.toggle('wide', !!prize.wide);
  el.classList.toggle('choose', !!prize.use); // Schmuck: zwei Knöpfe statt „Tippen zum Weiterfliegen“
  $('#party-title').textContent = prize.title;
  $('#party-box').src = BOX; $('#party-open').src = BOX_OPEN;
  $('#party-crew').innerHTML = (prize.row || []).map((src, k) => `<img src="${src}" alt="" style="--k:${k}">`).join('');
  el.classList.add('show'); syncBackdrop();
  if (Kit.reducedMotion) { partyWin(); return; }
  partyPhase('drop'); sfx.boxDrop();
  partyIn(1050, () => { partyPhase('shake'); vibe([30, 90, 20, 60, 20, 60, 30]); });
  partyIn(2050, partyOpen);
}
function partyPhase(p) { party.phase = p; $('#party').dataset.phase = p; }
function boxPoint() { const r = $('#party-open').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.45]; }
function partyOpen() {
  partyPhase('open'); sfx.boxOpen(); vibe([50, 30, 30]);
  const [x, y] = boxPoint();
  burst(x, y, 22, SPARK_COLORS, { spread: 150, size: 20 });
  // Walze: wird langsamer und bleibt beim Neuen stehen (pool beginnt mit ihm)
  const pool = [party.hero, ...party.pool().filter((src) => src !== party.hero)], reel = $('#party-reel');
  let at = 0;
  for (let k = 0; k < REEL; k++) {
    partyIn(at, () => {
      reel.src = pool[(REEL - 1 - k) % pool.length];
      reel.getAnimations().forEach((a) => a.cancel());
      reel.animate([{ transform: 'translateY(42%) scale(.3)', opacity: 0.4 }, { transform: 'none', opacity: 1 }], { duration: 60 + k * 9, easing: 'ease-out' });
      sfx.reel(k / (REEL - 1)); vibe(8);
      if (k % 3 === 0) burst(...boxPoint(), 5, SPARK_COLORS, { spread: 130, size: 16 });
    });
    at += 80 + Math.pow(k / (REEL - 1), 3) * 330;
  }
  // Strahlenkranz kurz vorher unsichtbar anlegen (.prep in style.css), dann ist er zur Enthüllung schon gezeichnet
  partyIn(Math.max(0, at - 500), () => $('#party').classList.add('prep'));
  partyIn(at + 260, partyWin);
}
function partyWin() {
  party.timers.forEach(clearTimeout); party.timers = [];
  const reel = $('#party-reel');
  reel.getAnimations().forEach((a) => a.cancel());
  reel.src = party.hero;
  partyPhase('win'); party.since = performance.now();
  sfx.newPilot(); vibe([60, 50, 60, 50, 140]);
  // Nicht alles im selben Bild: erst Pilot, Titel und Funken, ein Bild später der Strahlenkranz (26 Kacheln), dann das
  // Konfetti. Die Android-App wartet mit dem Bild, bis alles Neue gezeichnet ist; zusammen waren das 0,18 s Stillstand.
  if (Kit.reducedMotion) { $('#party').classList.add('rays'); confetti(110); }
  else { partyIn(34, () => $('#party').classList.add('rays')); partyIn(90, () => confetti(110)); }
  const cx = innerWidth / 2, cy = innerHeight * 0.4, cols = [party.color, '#ffd23f', '#fff'];
  burst(cx, cy, 34, cols, { spread: 210, size: 28 });
  // Feuerwerk ringsum
  if (!Kit.reducedMotion) [[0.2, 0.22], [0.82, 0.3], [0.3, 0.62], [0.75, 0.12], [0.15, 0.45], [0.86, 0.6]].forEach(([x, y], k) => partyIn(350 + k * 330, () => { burst(innerWidth * x, innerHeight * y, 14, cols, { spread: 100, size: 18 }); if (k % 2) sfx.sparkle(); }));
}
function tapParty() {
  if (!party) return;
  if (party.phase !== 'win') { partyWin(); return; }
  if (performance.now() - party.since < 700) return; // der Tipp zum Vorspringen soll nicht gleich alles schließen
  if (party.use) return; // Schmuck: Die beiden Knöpfe entscheiden, ein Tipp daneben schließt nichts
  closeParty();
}
function closeParty() {
  const { done } = party;
  endParty(); syncBackdrop(); done();
}
// Schmuck aus der Truhe: gleich benutzen (Wunsch von Tobias, 26.12.2026) oder nur weiter. Wer weitergeht, findet ihn im Flugbuch.
function chooseParty(use) {
  if (!party?.use || party.phase !== 'win') return;
  if (use) {
    for (const id of party.use) store.rang.use[itemKind(id)] = id;
    save(); applyLook(); applyDaytime();
  }
  closeParty();
}
function endParty() {
  if (!party) return;
  party.timers.forEach(clearTimeout); party = null;
  $('#party').classList.remove('show', 'rays', 'prep');
}

// ---------- Flugbuch: Ränge und Sammlung (js/rang.js) ----------
const KIND_KEY = { sky: 'settings.sky', land: 'gear.land', gast: 'gear.gast', pal: 'gear.pal', x: 'gear.x', fx: 'gear.fx' };
const SKY_KEY = { auto: 'settings.sky.auto', tag: 'settings.sky.day', nacht: 'settings.sky.night', morgen: 'sky.morgen', abend: 'sky.abend' };
const KIND_COLOR = { sky: '#6cc3f7', pal: '#ff8fc7', fx: '#ffd23f' };
const itemKind = (id) => id.split(':')[0];
const itemLabel = (id) => { const [kind, name] = id.split(':'); return kind === 'sky' ? t(SKY_KEY[name]) : t(`${kind}.${name}`); };
// „Farbwelt „Sorbet““: Art und Name zusammen, für Aufzählungen und die Truhe
const itemName = (id) => (itemKind(id) === 'sky' ? `${t('settings.sky')}: ${itemLabel(id)}` : t('reward.item', { kind: t(KIND_KEY[itemKind(id)]), name: itemLabel(id) }));
const rewardName = (w) => (w.type === 'unlock' ? UNLOCK_NAME(w.key) : itemName(w.id));
const lockSvg = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 10.5V8a4.5 4.5 0 0 1 9 0v2.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"/><rect x="5" y="10.5" width="14" height="10.5" rx="3" fill="currentColor"/></svg>';

let bookReturn = 'home';
function openBook() { bookReturn = currentScreen === 'game' || currentScreen === 'book' ? 'home' : currentScreen; renderBook(); show('book'); $('#book-scroll').scrollTop = 0; }
// Beim Verlassen gilt alles als gesehen: „Neu“ verschwindet beim nächsten Mal
function closeBook() { const R = store.rang; if (R.news || R.fresh.length) { R.news = false; R.fresh = []; save(); } show(bookReturn); }
function renderBook(keep = currentScreen === 'book') {
  const xp = store.xp || 0, r = rankInfo(xp), R = store.rang, ns = noAdsState(), na = ns === 'owned';
  // Kopf: Rang und Balken
  $('#book-lvl').textContent = r.lvl;  $('#book-name').textContent = r.name;
  setRankBar($('#book-fill'), r.frac, true);
  $('#book-next').textContent = tp('book.next', r.to - xp, { lvl: r.lvl + 1 });
  // Sammlung: was es gibt, was angelegt ist, ab welchem Rang der Rest kommt. Was einem gehört, steht vorn.
  // wird neu gezeichnet, während das Flugbuch offen ist (z. B. nach dem Dankeschön), bleiben die Reihen an ihrer Stelle
  const lefts = $$('#book-gear .gear-list').map((l) => l.scrollLeft);
  $('#book-gear').innerHTML = KINDS.map((kind) => {
    const all = [BASE[kind], ...ITEMS.filter((x) => x.kind === kind).map((x) => x.id)], on = using(R, kind, na);
    const list = [...all.filter((id) => owns(R, id, na)), ...all.filter((id) => !owns(R, id, na))];
    return `<div class="gear-row"><b>${t(KIND_KEY[kind])}</b><div class="gear-list">${list.map((id) => {
      const have = owns(R, id, na); // was noch in einer Truhe wartet, sieht aus wie alles andere Gesperrte: Es bleibt eine Überraschung
      return `<button class="gear${id === on ? ' on' : ''}${have ? '' : ' locked'}" data-use="${id}" aria-pressed="${id === on}">
        ${R.fresh.includes(id) && have ? `<span class="badge">${t('crew.new')}</span>` : ''}
        <span class="gear-pic"><img src="${iconUrl(id)}" alt="">${have ? '' : lockSvg}</span>
        <span class="gear-name">${itemLabel(id)}</span>
      </button>`;
    }).join('')}</div></div>`;
  }).join('');
  if (keep) $$('#book-gear .gear-list').forEach((l, k) => { l.scrollLeft = lefts[k] || 0; });
  // Dankeschön für „Werbung entfernen“: nur in der App, solange der Store den Kauf anbietet und Regenbogen noch fehlt
  const gift = $('#book-gift');
  gift.hidden = !(ns === 'offer' && !owns(R, GIFT));
  if (!gift.hidden) $('#book-gift-pic').src = iconUrl(GIFT);
  // Ränge: oben der eigene und die nächsten (das Ziel zuerst), darunter die geschafften
  const last = Math.max(r.lvl + 5, 10), ahead = [], done = [], left = pool(R, na).length;
  let ahead0 = 0; // wie viele Truhen-Ränge voraus schon gezählt sind: Mehr Truhen als fehlende Schmuckstücke gibt es nicht
  for (let l = r.lvl; l <= last; l++) ahead.push(l);
  for (let l = r.lvl - 1; l >= 1; l--) done.push(l);
  const row = (l) => {
    const state = l < r.lvl ? 'done' : l === r.lvl ? 'cur' : l === r.lvl + 1 ? 'next' : 'far';
    // Truhen-Rang: geschafft zeigt, was herauskam; davor steht nur „Truhe“, solange noch Schmuck fehlt
    const got = isChest(l) && R.own.find((id) => R.at[id] === l);
    const chest = isChest(l) && !got && (l > r.lvl ? ++ahead0 <= left : R.due.some((id) => R.at[id] === l));
    const pills = got ? `<span class="pill"><img src="${iconUrl(got)}" alt="">${itemLabel(got)}</span>`
      : chest ? `<span class="pill"><img src="${BOX}" alt="">${t('book.chest')}</span>`
        : rewards(l).filter((w) => w.type === 'unlock').map((w) => `<span class="pill">${rewardName(w)}</span>`).join('');
    const info = state === 'cur' ? t('book.here') : state === 'next' ? tp('book.next', rankXp(l) - xp, { lvl: l }) : state === 'far' ? t('book.from', { n: rankXp(l) }) : '';
    return `<div class="rr ${state}">
      <span class="rank-lvl">${l}</span>
      <div class="rr-main"><b>${rankName(l)}</b>${info ? `<small>${info}</small>` : ''}<div class="pills">${pills}</div></div>
    </div>`;
  };
  $('#book-road').innerHTML = ahead.map(row).join('') + (done.length ? `<h3>${t('book.done')}</h3>${done.map(row).join('')}` : '');
}
// Schmuck anlegen. Was noch nicht da ist, sagt, dass es aus einer Truhe kommt.
function useItem(el) {
  const id = el.dataset.use, R = store.rang, na = noAds();
  sfx.click();
  if (!owns(R, id, na)) {
    el.classList.remove('wiggle'); void el.offsetWidth; el.classList.add('wiggle');
    return toast(t('book.fromChest', { name: itemName(id) }));
  }
  R.use[itemKind(id)] = id; save();
  applyLook(); applyDaytime();
  // nur die Markierung umsetzen, nichts neu zeichnen: Die Reihe bleibt, wo sie hingeschoben wurde (Fehler 26.12.2026:
  // nach dem Tipp sprang sie an den Anfang zurück)
  for (const b of el.parentElement.querySelectorAll('.gear')) { const on = b === el; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  const r = el.querySelector('.gear-pic')?.getBoundingClientRect();
  if (r) burst(r.left + r.width / 2, r.top + r.height / 2, 9, SPARK_COLORS, { spread: 60, size: 15 });
}

// Alle Schmuckstücke eines Aufstiegs kommen zusammen aus einer Truhe, danach geht es im Gewinnfenster weiter
const prizeOf = (list) => ({
  icon: true, wide: list.length > 1, color: KIND_COLOR[itemKind(list[0].id)], hero: iconsUrl(list.map((w) => w.id)),
  // ein Stück mit Art und Name, mehrere nur mit Namen (die Bildchen zeigen, was es ist)
  title: t('prize.item', { name: list.length > 1 ? fmtList(list.map((w) => itemLabel(w.id))) : itemName(list[0].id) }),
  pool: () => ITEMS.map((x) => iconUrl(x.id)),
  use: list.map((w) => w.id),
});
function showPrizes(list, done = () => {}) {
  if (!list.length) return done();
  openParty(prizeOf(list), () => { renderHome(); done(); });
}

// Hinweis im Flugbuch: „Werbung entfernen“ bringt Regenbogen sofort. Der Tipp öffnet das Fenster „Extras“ des Kits.
function openGift() {
  Kit.countOffer('flugbuch-dank', 'tap');
  if (debugDank) { debugDank = 'owned'; return noAdsChanged(); } // Testzugang: ohne Store
  if (!Kit.shop.open('flugbuch')) toast(Kit.t('kit.shopOffline'));
}
// Kauf, Erstattung, Kauf auf einem anderen Gerät: Dankeschön einmal überreichen und neu zeichnen
function noAdsChanged() {
  const w = noAds() ? thank(store.rang) : null;
  if (noAds()) save();
  applyLook(); applyDaytime(); renderHome();
  if (currentScreen === 'book') renderBook();
  // aus der Truhe, aber nur, wenn gerade nichts anderes offen ist (sonst zeigt „Neu“ im Flugbuch darauf)
  if (w && !document.querySelector('.modal.show, .rankup.show, dialog[open]')) showPrizes([w], () => { if (currentScreen === 'book') renderBook(); });
}
Kit.on('shop', noAdsChanged);

function crewEvent(name, group = 'crew') { if (Kit.stats.on) Kit.countEvent(Kit.stats.path(group, name), Kit.countTitle(`${group}: ${name}`)); }

// ---------- Rätsel teilen (js/teilen.js, erst beim Antippen geladen) ----------
let shared = null; // { file, text }
async function openShare() {
  const puzzle = { n: G.n, regions: Array.from(G.regions) }, img = $('#share-img'), plain = (k) => t(k).replace(/<[^>]+>/g, '');
  shared = null; img.hidden = true; $('#share-send').disabled = true;
  openModal('#modal-share');
  try {
    const m = await import('./teilen.js');
    const c = await m.page(puzzle, { title: t('share.text'), sub: `${diffName(G.diff)} · ${G.n} × ${G.n}`, rules: ['rules.zone', 'rules.line', 'rules.touch'].map(plain), more: t('share.more') }, { rtl: document.documentElement.dir === 'rtl' });
    const file = await m.fileOf(c);
    if (img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
    img.src = URL.createObjectURL(file); img.hidden = false;
    shared = { file, text: `${t('share.text')}
${linkFor(puzzle)}`, send: m.send };
    $('#share-send').disabled = false;
  } catch (e) { console.warn('Teilen:', e); closeModal('#modal-share'); toast(t('share.failed')); }
}
async function sendShare() {
  if (!shared) return;
  const how = await shared.send(shared.file, shared.text);
  if (how === 'cancel') return;
  closeModal('#modal-share');
  crewEvent('raetsel-geteilt', 'freund');
  if (how === 'saved') toast(t('share.saved'), 'good');
}

// ---------- Modals & Toast ----------
function openModal(sel) { const m = $(sel); m.classList.add('show'); m.setAttribute('aria-hidden', 'false'); syncBackdrop(); }
function closeModal(sel) { const m = $(sel); m.classList.remove('show'); m.setAttribute('aria-hidden', 'true'); syncBackdrop(); }

let toastT = null;
// sticky: bleibt stehen, bis man draufdrückt (für Tipps)
function toast(msg, kind = '', { sticky = false } = {}) {
  const t = $('#toast');
  if (t.classList.contains('sticky') && !sticky) clearHighlights(); // Tipp wird verdrängt
  t.textContent = msg;
  if (sticky) t.insertAdjacentHTML('beforeend', '<span class="toast-close" aria-hidden="true">×</span>');
  t.className = 'toast ' + kind + (sticky ? ' sticky' : '');
  t.setAttribute('role', sticky ? 'button' : 'status');
  void t.offsetWidth;
  t.classList.add('show');
  clearTimeout(toastT);
  if (!sticky) toastT = setTimeout(() => t.classList.remove('show'), 2600);
}
function hideToast() {
  clearTimeout(toastT);
  const t = $('#toast');
  if (t.classList.contains('sticky')) clearHighlights();
  t.classList.remove('show', 'sticky');
}
$('#toast').addEventListener('click', () => { if ($('#toast').classList.contains('sticky')) hideToast(); });

// ---------- Erster Flug: Führung und Zählung ----------
// GoatCounter-Ereignisse ohne Kennung, je Gerät einmal: tutorial/thermikdoku/<kanal>/neu-start, neu-1 … neu-3, neu-skip,
// neu-win und dazu neu-win-bis40s, -bis90s oder -langsam. „neu-“ trennt sie vom alten Ersten Flug (start, step-1 …).
function tutEvent(name) {
  if (store.tut.sent.includes(name)) return;
  store.tut.sent.push(name); save();
  if (Kit.stats.on) Kit.countEvent(Kit.stats.path('tutorial', name), Kit.countTitle(`Erster Flug: ${name}`));
}
const coach = createCoach({
  screen: $('#screen-game'),
  panel: $('#coach'),
  hand: $('#coach-hand'),
  t,
  board: () => ({ cells: G.cells, cellEls: G.cellEls }),
  cross: (i) => { if (!G.done) setCells([[i, 1]]); },
  onStep: (n) => tutEvent(`neu-${n}`),
});
// Überspringen: gleich ins erste richtige Rätsel
function skipTutorial() {
  coach.stop();
  G.tutorial = false;
  store.tut.done = true;
  delete store.current.tut;
  save();
  tutEvent('neu-skip');
  startGame({ mode: 'free', diff: giftDiff() || 'leicht' });
}

// ---------- Eingabe auf dem Brett ----------
(function setupBoardInput() {
  const board = $('#board');
  let drag = null;
  const cellAt = (x, y) => {
    const el = document.elementFromPoint(x, y);
    const c = el && el.closest && el.closest('#board .cell');
    return c ? Number(c.dataset.i) : null;
  };
  board.addEventListener('pointerdown', (e) => {
    if (G.done || !G.cells) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i == null) return;
    e.preventDefault();
    unlockAudio();
    try { board.setPointerCapture(e.pointerId); } catch {}
    const v = G.cells[i];
    // Erster Flug: Wischen setzt nur × (nie entfernen), auch wenn es auf einem schon belegten Feld beginnt
    const mode = G.mods.wolkenflug ? null : G.tutorial ? 1 : v === 0 ? 1 : v === 1 ? 0 : null;
    drag = { id: e.pointerId, start: i, moved: false, long: false, mode, visited: new Set([i]), snap: null };
    G.cellEls[i].classList.add('press');
    drag.timer = setTimeout(() => {
      if (!drag || drag.moved) return;
      drag.long = true;
      G.cellEls[i].classList.remove('press');
      if (G.tutorial) return introTap(i, 'glider');
      pushHistory();
      setCells([[i, G.cells[i] === 2 ? 0 : 2]]);
    }, 430);
  });
  board.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id || drag.long) return;
    const i = cellAt(e.clientX, e.clientY);
    if (i == null || drag.visited.has(i)) return;
    if (drag.mode == null) return; // Start auf einem Schirm: kein Wischen
    if (!drag.moved) {
      drag.moved = true;
      clearTimeout(drag.timer);
      G.cellEls[drag.start].classList.remove('press');
      pushHistory();
      if (!G.tutorial) store.swiped = true; // kennt das Wischen, kein Hinweis nötig
      paint(drag.start);
    }
    drag.visited.add(i);
    paint(i);
  });
  function paint(i) {
    if (G.tutorial) return introPaint(i); // fremde Felder still auslassen
    const v = G.cells[i];
    if (drag.mode === 1 && v === 0) setCells([[i, 1]]);
    else if (drag.mode === 0 && v === 1) setCells([[i, 0]]);
  }
  const end = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    clearTimeout(drag.timer);
    G.cellEls[drag.start]?.classList.remove('press');
    if (!drag.moved && !drag.long && e.type === 'pointerup') tapCell(drag.start);
    drag = null;
  };
  board.addEventListener('pointerup', end);
  board.addEventListener('pointercancel', end);
  board.addEventListener('contextmenu', (e) => e.preventDefault());
})();

// ---------- Hilfe-Beispiel ----------
function buildHelpExample() {
  const regions = Int8Array.from([0, 0, 1, 1, 0, 0, 1, 1, 2, 2, 3, 1, 2, 3, 3, 3]);
  const els = buildBoardInto($('#help-board'), 4, regions, ['#ffd6a5', '#9eeaf9', '#c8f7c5', '#cdc1ff']);
  [1, 7, 8, 14].forEach((i, k) => {
    const g = document.createElement('div');
    g.className = 'g-wrap';
    g.style.animationDelay = `${0.2 + k * 0.18}s`;
    g.innerHTML = gliderHTML(k);
    els[i].appendChild(g);
  });
  [0, 2, 3, 5].forEach((i) => els[i].insertAdjacentHTML('beforeend', X_HTML));
}

// ---------- Buttons ----------
let helpReturn = 'home';
let pendingStart = null;
document.addEventListener('click', (e) => {
  const use = e.target.closest('[data-use]');
  if (use) { useItem(use); return; }
  const dc = e.target.closest('[data-diff]');
  if (dc) {
    sfx.click();
    const diff = dc.dataset.diff;
    if (!isUnlocked(diff) && giftDiff() !== diff) {
      dc.classList.remove('wiggle'); void dc.offsetWidth; dc.classList.add('wiggle');
      toast(needText(diff));
      return;
    }
    if (!store.tut.started) startGame({ mode: 'free', diff: 'leicht' }); // der Erste Flug erklärt alles selbst
    else if (!store.seenHelp) { store.seenHelp = true; save(); pendingStart = { mode: 'free', diff }; helpReturn = 'start'; openHelp(); }
    else startGame({ mode: 'free', diff });
    return;
  }
  const mb = e.target.closest('[data-mod]');
  if (mb) {
    sfx.click();
    const m = MOD_BY_KEY[mb.dataset.mod];
    mb.classList.remove('jelly'); void mb.offsetWidth; mb.classList.add('jelly');
    if (!isUnlocked(m.key)) { toast(needText(m.key)); return; }
    store.mods[m.key] = !store.mods[m.key]; save();
    mb.classList.toggle('on', store.mods[m.key]);
    mb.setAttribute('aria-pressed', store.mods[m.key]);
    toast(store.mods[m.key] ? t('mod.on', { name: modName(m.key), desc: modDesc(m.key) }) : t('mod.off', { name: modName(m.key) }), store.mods[m.key] ? 'good' : '');
    return;
  }
  const b = e.target.closest('[data-action]');
  if (!b) return;
  unlockAudio();
  const a = b.dataset.action;
  if (b.matches('.btn, .tool, .icon-btn, .rank')) { b.classList.remove('jelly'); void b.offsetWidth; b.classList.add('jelly'); }
  if (!['undo', 'hint', 'reset', 'party-tap'].includes(a)) sfx.click();
  switch (a) {
    case 'zeitflug':
      if (!isUnlocked('zeitflug')) { b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle'); toast(needText('zeitflug')); break; }
      startGame({ mode: 'zeitflug', fresh: true });
      break;
    case 'wind-retry': windRetry(true); break;
    case 'wind-continue': windRetry(false); break;
    case 'wind-menu': closeModal('#modal-wind'); show('home'); break;
    case 'rank': openBook(); break;
    case 'book-close': closeBook(); break;
    case 'book': if ($('#modal-win').classList.contains('show')) closeModal('#modal-win'); openBook(); break;
    case 'gift-open': openGift(); break;
    case 'party-tap': tapParty(); break;
    case 'party-use': chooseParty(true); break;
    case 'party-skip': chooseParty(false); break;
    case 'rankup-close': {
      $('#rankup').classList.remove('show'); syncBackdrop();
      if (rankChest) { rankChest = false; showPrizes(takeChest()); }
      break;
    }
    case 'home': show('home'); break;
    case 'back-from-game':
      if (G.mode === 'zeitflug' && G.run && !G.done) { G.run = null; G.done = true; toast(t('zeitflug.aborted')); }
      show('home');
      break;
    case 'help': helpReturn = currentScreen; openHelp(); break;
    case 'help-close':
      if (helpReturn === 'start' && pendingStart) { helpReturn = 'home'; startGame(pendingStart); pendingStart = null; }
      else show(helpReturn === 'start' ? 'home' : helpReturn);
      break;
    case 'undo': undo(); break;
    case 'crew': if ($('#modal-win').classList.contains('show')) closeModal('#modal-win'); openCrew(); break;
    case 'crew-close': show(crewReturn); break;
    case 'coach-skip': skipTutorial(); break;
    case 'tutorial': startGame({ mode: 'free', diff: 'leicht', fresh: true, tutorial: true }); break;
    case 'hint': requestHint(); break;
    case 'hint-watch': hintWatch(); break;
    case 'hint-later': closeHintWait(); break;
    case 'reset':
      if (G.done) break;
      $('#new-puzzle-btn').style.display = G.mode === 'free' ? '' : 'none';
      openModal('#modal-new');
      break;
    case 'clear-board': closeModal('#modal-new'); resetBoard(); break;
    case 'new-puzzle': closeModal('#modal-new'); if (G.key === 'tut') delete store.current.tut; startGame({ mode: 'free', diff: openDiff(G.diff), fresh: true }); break;
    case 'new-cancel': closeModal('#modal-new'); break;
    case 'next':
      closeModal('#modal-win');
      // Nach dem Ersten Flug geht es ohne Umweg weiter, dort gibt es nie Werbung
      if ($('#modal-win .win-card').classList.contains('first')) { startGame({ mode: 'free', diff: giftDiff() || 'leicht' }); break; }
      if (G.mode === 'zeitflug') startGame({ mode: 'zeitflug', fresh: true });
      else { const d = giftDiff() || openDiff(G.diff); startGame({ mode: 'free', diff: d, storm: stormDue(d) }); }
      break;
    case 'share': openShare(); break;
    case 'share-send': sendShare(); break;
    case 'share-close': closeModal('#modal-share'); break;
    case 'win-menu': closeModal('#modal-win'); show('home'); break;
  }
});
function openHelp() { buildHelpExample(); show('help'); }


// Doppeltipp-Zoom auf iOS verhindern
let lastTouch = 0;
document.addEventListener('touchend', (e) => {
  const now = Date.now();
  if (now - lastTouch < 350 && !e.target.closest('.help-scroll, .kit-dialog')) e.preventDefault();
  lastTouch = now;
}, { passive: false });

// verzögerte Aktion nur ausführen, wenn noch dasselbe Rätsel offen ist
function later(fn, ms) {
  const k = G.key;
  setTimeout(() => { if (G.key === k && !G.done) fn(); }, ms);
}

// ---------- Startseite: verspielte Details ----------
$('#title').innerHTML = [...'Thermikdoku'].map((ch, i) =>
  `<span class="${i >= 7 ? 'y' : ''}" style="animation-delay:${0.45 + i * 0.05}s"><i class="lb" style="animation-delay:${2 + i * 0.12}s">${ch}</i></span>`).join('');

$('#logo').addEventListener('click', () => {
  unlockAudio();
  const l = $('#logo');
  if (l.classList.contains('loop')) return;
  l.classList.add('loop');
  sfx.whee(); vibe(20);
  const r = l.getBoundingClientRect();
  burst(r.left + r.width / 2, r.top + r.height / 2, 14, SPARK_COLORS, { spread: r.width * 0.9, size: 18 });
  // Neuer Pilot: andere Schirmfarbe oder ein freigespielter Tierpilot (nie derselbe wie gerade).
  // Schon jetzt laden und mitten im Überschlag tauschen (≈45 % der Loop-Animation, Schirm steht kopf).
  const img = l.querySelector('img');
  const next = logoPick(img.src);
  const pre = new Image(); pre.src = next; pre.decode?.().catch(() => {});
  setTimeout(() => { img.src = next; }, 450);
  setTimeout(() => l.classList.remove('loop'), 1000);
});
/** Zufälliges Bild für das Logo: sechs Schirmfarben plus alle freigespielten Tierpiloten, ohne das aktuelle */
function logoPick(cur) {
  const humans = [0, 1, 2, 3, 4, 5].map(sprite), animals = joined(store.crew).map(pilotSrc);
  // Tiere etwas häufiger als ihr Anteil, damit sie auch bei wenigen freigespielten oft auftauchen
  const fromAnimals = animals.length && Math.random() < 0.45;
  const pool = (fromAnimals ? animals : humans).filter((src) => !cur.endsWith(src));
  const from = pool.length ? pool : humans.filter((src) => !cur.endsWith(src));
  return from[Math.floor(Math.random() * from.length)];
}

setInterval(() => {
  if (currentScreen !== 'home' || document.hidden) return;
  const cards = $$('.diff-card');
  if (!cards.length) return;
  const resume = cards.filter((c) => c.querySelector('.badge'));
  const pool = resume.length && Math.random() < 0.6 ? resume : cards;
  const c = pool[Math.floor(Math.random() * pool.length)];
  c.classList.remove('wiggle'); void c.offsetWidth; c.classList.add('wiggle');
}, 4200);

// Hintergrund-Flieger: In beiden sitzt bei jeder Runde ein zufälliges Mitglied der freigespielten Crew. Der Mensch ist
// dabei ein Mitglied wie jedes Tier (gleich wahrscheinlich, Schirmfarbe dann zufällig). Die beiden zeigen nie denselben.
// Der zweite Flieger erscheint erst, wenn es neben dem Menschen mindestens ein Tier gibt (skyCrew, auch nach einer Party).
const skyA = $('.sky-glider'), skyB = $('.sky-glider.g2');
const skyImg = (el) => el.querySelector('img');
const isHumanSrc = (src) => /glider-\d\.webp$/.test(src || '');
/** Zufälliges Crew-Mitglied als Bild, möglichst nicht das, das gerade im anderen Flieger sitzt */
function skyPick(not = '') {
  const members = ['human', ...joined(store.crew).map(pilotSrc)];
  const pool = members.filter((m) => (m === 'human' ? !isHumanSrc(not) : !not.endsWith(m)));
  const from = pool.length ? pool : members;
  const m = from[Math.floor(Math.random() * from.length)];
  return m === 'human' ? sprite(Math.floor(Math.random() * 6)) : m;
}
// Als Funktion statt mit skyA/skyB, weil renderHome sie schon vor dieser Stelle aufruft
function skyCrew() {
  const a = $('.sky-glider img'), b = $('.sky-glider.g2'), img = b.querySelector('img');
  const has = joined(store.crew).length > 0;
  // Erster Flieger: gleich beim Laden zufällig, nicht erst nach der ersten Runde (40 s)
  if (!a.dataset.picked) { a.dataset.picked = '1'; a.src = skyPick(); }
  b.hidden = !has;
  if (has && !img.getAttribute('src')) img.src = skyPick(a.src);
  if (!has) img.removeAttribute('src');
}
skyA.addEventListener('animationiteration', (e) => {
  if (e.animationName === 'skyGlide') skyImg(skyA).src = skyPick(skyB.hidden ? skyImg(skyA).src : skyImg(skyB).src);
});
skyB.addEventListener('animationiteration', (e) => {
  if (e.animationName === 'skyGlide2') skyImg(skyB).src = skyPick(skyImg(skyA).src);
});
skyCrew();

// ---------- Tageszeit ----------
// Sonnenauf- und -untergang grob für die Mitte Deutschlands (51° N, 10° O), in der Ortszeit des Geräts
function sunTimes(d = new Date()) {
  const rad = Math.PI / 180, lat = 51 * rad, lon = 10;
  const doy = Math.round((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  const decl = 23.44 * rad * Math.sin(2 * Math.PI * (284 + doy) / 365);
  const b = 2 * Math.PI * (doy - 81) / 364;
  const eot = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b); // Zeitgleichung in Minuten
  const noon = 12 - lon / 15 - d.getTimezoneOffset() / 60 - eot / 60;
  // -0.83° Sonnenhöhe: Oberkante der Sonne am Horizont
  const h = Math.acos((Math.sin(-0.83 * rad) - Math.sin(lat) * Math.sin(decl)) / (Math.cos(lat) * Math.cos(decl))) / rad / 15;
  return { rise: noon - h, set: noon + h };
}
const DAYTIMES = ['morgen', 'tag', 'abend', 'nacht'];
const THEME_COLORS = { morgen: '#f7b8a4', tag: '#6cc3f7', abend: '#f08a6c', nacht: '#1d2a4d' };
function daytime(d = new Date()) {
  const forced = new URLSearchParams(location.search).get('zeit'); // zum Ausprobieren: ?zeit=nacht
  if (DAYTIMES.includes(forced)) return forced;
  // Himmel aus dem Flugbuch: ein fester (Tag, Nacht, Morgenrot, Abendrot), sonst nach Uhrzeit
  const sky = using(store.rang, 'sky', noAds()).slice(4);
  if (DAYTIMES.includes(sky)) return sky;
  const t = d.getHours() + d.getMinutes() / 60, { rise, set } = sunTimes(d);
  if (t < rise - 0.5 || t >= set + 0.75) return 'nacht';
  if (t < rise + 1.5) return 'morgen';
  if (t >= set - 1.5) return 'abend';
  return 'tag';
}
function applyDaytime() {
  const dt = daytime();
  if (document.documentElement.dataset.daytime === dt) return;
  document.documentElement.dataset.daytime = dt;
  $('meta[name="theme-color"]').setAttribute('content', THEME_COLORS[dt]);
}
applyDaytime();
setInterval(applyDaytime, 60000);

// Den Himmel wählt man im Flugbuch (früher eine Zeile in den Einstellungen): renderBook, useItem.
// Sternenhimmel: unregelmäßig verteilt, verschieden groß und hell, funkeln versetzt.
// Die Sterne funkeln in kleinen Gruppen nach Himmelsfeldern (COLS × ROWS), jede Gruppe mit eigenem Takt:
// eine Animation je Feld statt je Stern, und jede Gruppe ist nur so groß wie ihr Feld (Grafikspeicher).
(function makeStars() {
  const rng = mulberry32(20261120);
  const tint = ['#ffffff', '#ffffff', '#fff3c4', '#d6e4ff'];
  const COLS = 6, ROWS = 8;
  const fields = new Map();
  for (let k = 0; k < 110; k++) {
    const big = rng() < 0.08;
    const s = big ? 3.5 + rng() * 2.5 : 1.4 + rng() * rng() * 2.8;
    const x = rng() * 100, y = Math.pow(rng(), 1.4) * 92; // Position in % des Himmels
    const c = Math.min(COLS - 1, Math.floor(x / (100 / COLS))), r = Math.min(ROWS - 1, Math.floor(y / (100 / ROWS)));
    const star = `<i class="${big ? 'big' : ''}" style="left:${((x - c * 100 / COLS) * COLS).toFixed(2)}%;top:${((y - r * 100 / ROWS) * ROWS).toFixed(2)}%;`
      + `--s:${s.toFixed(1)}px;--c:${tint[Math.floor(rng() * tint.length)]}"></i>`;
    const key = r * COLS + c;
    if (!fields.has(key)) fields.set(key, []);
    fields.get(key).push(star);
  }
  $('#stars').innerHTML = [...fields].map(([key, stars]) => {
    const c = key % COLS, r = (key / COLS) | 0;
    return `<div class="tw" style="left:${(c * 100 / COLS).toFixed(3)}%;top:${(r * 100 / ROWS).toFixed(3)}%;width:${(100 / COLS).toFixed(3)}%;height:${(100 / ROWS).toFixed(3)}%;`
      + `--t:${(1.6 + rng() * 2.8).toFixed(2)}s;--d:-${(rng() * 4).toFixed(1)}s">${stars.join('')}</div>`;
  }).join('');
})();
document.addEventListener('visibilitychange', () => { if (!document.hidden) applyDaytime(); });

// ---------- Sprachwechsel ----------
// Statische Texte übersetzt das Kit (data-i18n), hier nur das Dynamische
function applyLang() {
  $('#logo img').alt = t('home.logoAlt');
  $('meta[name="description"]').setAttribute('content', t('meta.description'));
  renderHome();
  if (currentScreen === 'book') renderBook();
  if (G.cells) updateGameSub();
  coach.relabel();
}
onLang(applyLang);

// ---------- Herold: Stufe wählen und alles freischalten ----------
// Nur im Aufnahmedialog des Herolds angemeldet (Kit.dev fehlt sonst). Statt Leveln gibt es hier die Stufen und den Zeitflug.
Kit.dev?.({
  levels: () => [...ALL_DIFFS.map((k) => ({ id: k, name: diffName(k) })), { id: 'zeitflug', name: t('zeitflug.name') }],
  start: (k) => {
    $$('.modal.show').forEach((m) => closeModal(`#${m.id}`));
    $('#rankup').classList.remove('show'); endParty(); syncBackdrop();
    if (k === 'zeitflug') startGame({ mode: 'zeitflug', fresh: true });
    else startGame({ mode: 'free', diff: k });
  },
  // Alles hängt an den Punkten: auf den Rang heben, der als letzter etwas freischaltet. Erster Flug und Anleitung gelten als gesehen.
  unlockAll: () => {
    store.xp = Math.max(store.xp || 0, ...Object.keys(UNLOCK_RANK).map(unlockXp));
    grant(store.rang, store.xp, { noAds: noAds() }); openChest(store.rang); applyLook();
    store.tut.started = true; store.tut.done = true; store.seenHelp = true;
    save();
    ALL_DIFFS.forEach((d, i) => setTimeout(() => refillPool(d), 200 + i * 300));
    if (currentScreen !== 'game') renderHome();
  },
  current: () => (currentScreen === 'game' ? (G.mode === 'zeitflug' ? 'zeitflug' : G.diff) : null),
});

// ---------- Start ----------
applyLang();
// Allererster Start (oder der Erste Flug blieb liegen): ohne Menü gleich aufs Brett. Der Spielbildschirm steht schon
// unter dem Startbild, Brett und Uhr kommen erst danach (sonst zählte das Startbild als Spielzeit).
if (!store.tut.done && !solvedTotal() && (!store.tut.started || isIntro(store.current.tut?.puzzle))) {
  $('#screen-game').classList.add('intro');
  $('#game-title').textContent = 'Thermikdoku';
  show('game');
  Kit.splashDone.then(() => startGame({ mode: 'free', diff: 'leicht' }));
}
arrivals();
// Vorrat für alle Stufen im Hintergrund füllen
ALL_DIFFS.filter(isUnlocked).forEach((d, i) => setTimeout(() => refillPool(d), 400 + i * 300));
// App-Store-Hinweis (nur iOS-Browser): wer schon ein Rätsel gelöst hat, sieht ihn gleich auf dem Startbildschirm,
// sonst beim ersten Zurückkehren nach dem Lösen (show('home')). Ende von game.js: Titel steht, splashDone ist erlaubt.
Kit.splashDone.then(() => { if (currentScreen === 'home') maybeShowAppStoreHint(solvedTotal()); });
