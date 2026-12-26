// Games Factory Kit: gemeinsame Bausteine für alle Spiele.
// Footer, Einstellungen (Sprache, Musik, Effekte, Vibration, Farbenblind, Animationen),
// Datenschutz, Impressum, Installieren, Offline, Speichern, Audio, Toasts.
// NICHT im Spiel bearbeiten: wird von der Factory per Kit-Update überschrieben.
import { createAudio } from './audio.js';
import { createSprites } from './sprite.js';
import { legalHtml } from './legal.js';
import { MORE_STRINGS } from './strings.js';

export const KIT_VERSION = '1.39.0';

/** Die Sprachen aller Spiele (Reihenfolge = Auswahl in den Einstellungen). Englisch ist der Rückfall. */
export const KIT_LANGUAGES = ['en', 'de', 'es', 'fr', 'pt', 'it', 'ja', 'ko', 'tr', 'id', 'ru', 'pl', 'nl', 'zh', 'vi', 'th', 'ar', 'hi', 'uk', 'sv'];
// zh = Chinesisch in Langzeichen (Taiwan, Hongkong: dort gibt es Google Play)

/**
 * Läuft das Spiel als Android-App aus dem Play Store (TWA)? Die App startet mit ?app=play.
 * Gemerkt wird das nur für diesen Tab (sessionStorage): localStorage teilt sich die TWA mit dem normalen
 * Chrome, sonst sähe die Website plötzlich aus wie die App.
 */
/**
 * Vertriebswege und was dort sichtbar ist. Das Kit erkennt den Weg selbst (Kit.channel) und blendet aus,
 * was dort nicht erlaubt oder nicht passend ist. Neue Stores (z.B. Apple) bekommen hier eine Zeile.
 *  web   Website und games.wust.dev („Wust-Store“)
 *  play  Android-App aus Google Play (Werft/Capacitor, früher TWA mit ?app=play)
 */
export const CHANNELS = {
  web:  { madeWith: true,  kofi: true,  install: true,  playHint: true,  ads: false, removeAds: false, review: false, countAs: '',    countLabel: 'Browser' },
  play:  { madeWith: false, kofi: false, install: false, playHint: false, ads: true,  removeAds: true,  review: true,  countAs: 'app', countLabel: 'Android-App' },
  apple: { madeWith: false, kofi: false, install: false, playHint: false, ads: true,  removeAds: true,  review: true,  countAs: 'ios', countLabel: 'iOS-App' },
};

/** Welche Spiele es als Android-App bei Google Play gibt: { <spiel-id>: <paketname> }, gepflegt von der Werft über die Website */
const PLAY_LIST = 'https://littlelift.games/play.json';
const GO_URL = 'https://littlelift.games/go/'; // Klickzähler des Studios (countGo)
const PLAY_LOGO = '<svg class="kit-play-logo" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 2.2 13.4 12l-9.8 9.8c-.4-.2-.6-.6-.6-1.1V3.3c0-.5.2-.9.6-1.1Z" fill="#00d7fe"/><path d="m16.7 8.7-3.3 3.3-9.8-9.8c.3-.2.8-.2 1.2 0Z" fill="#00f076"/><path d="m16.7 15.3-11.9 6.5c-.4.2-.9.2-1.2 0l9.8-9.8Z" fill="#f63448"/><path d="m16.7 8.7 3.6 2c.9.5.9 1.8 0 2.3l-3.6 2-3.3-3.3Z" fill="#ffd500"/></svg>';
const APPLE_LOGO = '<svg class="kit-play-logo" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.2-1.7-3-1.9-3.6-1.9-1.5-.2-3 .9-3.7.9-.8 0-2-.9-3.2-.8-1.7 0-3.2 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8s1.9.8 3.2.8c1.3 0 2.1-1.2 2.9-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.3-.9-2.3-3.9ZM14 5.5c.7-.8 1.1-1.9 1-3-1 0-2.1.6-2.8 1.4-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.5 2.8-1.3Z"/></svg>';

function detectApp() {
  try {
    if (window.Werft?.app) return window.Werft.platform === 'ios' ? 'apple' : 'play'; // native App aus der Werft (Capacitor)
    const q = new URLSearchParams(location.search).get('app');
    if (q) sessionStorage.setItem('kit:app', q);
    return sessionStorage.getItem('kit:app') || null;
  } catch { return null; }
}


/**
 * Handy-Rahmen: Auf breiten Bildschirmen (Desktop, Tablet quer) läuft das Spiel im Seitenverhältnis eines Handys.
 * Die Seite lädt sich dafür selbst in einen iframe. Drinnen sind innerWidth, 100vw, Dialoge und fixed-Elemente
 * dann handybreit, ohne dass ein Spiel etwas anpassen muss. Handys (auch quer) und die App bekommen keinen Rahmen.
 */
const FRAME_RATIO = 9 / 19.5;
function inKitFrame() { try { return window !== top && !!parent.document.documentElement.classList.contains('kit-frame-host'); } catch { return false; } }
function wantsFrame() {
  if (window.Werft?.app || window !== top) return false; // App, oder schon eingebettet (Karakuri-Vorschau, Portal)
  if (new URLSearchParams(location.search).get('frame') === '0') return false;
  const phone = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
  return !phone && innerWidth / innerHeight > FRAME_RATIO * 1.35;
}
function buildFrame() {
  const html = document.documentElement;
  html.classList.add('kit-frame-host');
  html.style.setProperty('--kit-frame-ratio', String(FRAME_RATIO));
  // Installieren: Chrome meldet das nur der obersten Seite, das Spiel im Rahmen holt es sich hier ab
  addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); window.kitInstallPrompt = e; });
  document.body.replaceChildren();
  const wrap = document.createElement('div'); wrap.className = 'kit-frame';
  const f = document.createElement('iframe');
  f.title = document.title; f.src = location.href;
  f.allow = 'autoplay; fullscreen; gamepad; screen-wake-lock';
  f.addEventListener('load', () => { f.contentWindow?.focus(); rootClass('kit-splash-gone'); }); // Rückfall, falls das Spiel nicht übernimmt
  wrap.append(f); document.body.append(wrap);
  // Tasten landen im Spiel, auch wenn jemand neben den Rahmen geklickt hat
  addEventListener('keydown', () => f.contentWindow?.focus());
  addEventListener('pointerdown', () => setTimeout(() => f.contentWindow?.focus()));
}

/**
 * Startbild: Little-Lift-Games-Logo, bis der Titelbildschirm fertig dasteht (mindestens SPLASH_MIN ms ab Seitenaufruf,
 * höchstens SPLASH_MAX als Notbremse). Es steht als html::after in kit.css und ist damit schon im ersten Bild da,
 * bevor irgendetwas vom Spiel sichtbar wird; hier wird es nur gesteuert. Fertig heißt: Kit.init ist durch, das Spiel-
 * Modul (js/game.js) ist samt aller Top-Level-awaits (Bilder, Schriften, Sprites, 3D) durchgelaufen, die Seite ist
 * geladen, Schriften und sichtbare Bilder sind bereit und ein Bild davon ist gemalt. Wer vorher Kit.splashDone
 * abfragt, sagt damit „ich bin bereit“. Sofort weg in fremden Einbettungen (Karakuri-Vorschau), bei Automatisierung
 * (Showcase, Prüfung) und mit ?splash=0. Im Handy-Rahmen übernimmt das Spiel im iframe, sobald sein kit.js läuft.
 * Antippen schließt es sofort.
 */
const SPLASH_MIN = 1200, SPLASH_MAX = 20000;
const splash = { started: false, out: false, ready: null, done: null, finish: null, gameDone: null, gameFinish: null };
splash.done = new Promise((r) => (splash.finish = r));
splash.gameDone = new Promise((r) => (splash.gameFinish = r));
const rootClass = (c, doc = document) => doc.documentElement.classList.add(c);
function splashWanted() {
  try {
    if (navigator.webdriver || new URLSearchParams(location.search).get('splash') === '0') return false;
    return window === top || inKitFrame();
  } catch { return false; }
}
function dropSplash() { rootClass('kit-splash-gone'); splash.out = true; splash.finish(); }
function startSplash() {
  if (splash.started) return;
  splash.started = true;
  rootClass('kit-splash-js'); // kit.js steuert, die 8-s-Notbremse in kit.css ist aus
  addEventListener('pointerdown', () => hideSplash(true), { once: true, capture: true });
  setTimeout(() => hideSplash(true), Math.max(0, SPLASH_MAX - performance.now()));
}
/** Das Spiel-Modul ist fertig, wenn ein dynamischer Import derselben Datei erfüllt ist (er wartet auf alle Top-Level-awaits). */
function watchGameModule() {
  const scripts = [...document.querySelectorAll('script[type="module"][src]')];
  const src = scripts[scripts.length - 1]?.src;
  if (!src) { splash.gameFinish(); return; }
  import(src).catch(() => {}).finally(() => splash.gameFinish());
}
const nextPaint = () => new Promise((r) => {
  const t = setTimeout(r, 200); // unsichtbarer Tab: kein requestAnimationFrame
  requestAnimationFrame(() => requestAnimationFrame(() => { clearTimeout(t); r(); }));
});
/** Wartet, bis der Titelbildschirm sicher komplett gezeigt werden kann, und blendet dann aus. */
function hideWhenReady() {
  if (splash.ready) return;
  // Erst hier, nicht beim Laden von kit.js: Jetzt wartet js/game.js auf ein await, ein Import liefert sein Ende
  watchGameModule();
  splash.ready = (async () => {
    await splash.gameDone;
    if (document.readyState !== 'complete') await new Promise((r) => addEventListener('load', r, { once: true }));
    await document.fonts?.ready;
    // Sichtbare Bilder fertig dekodieren, damit der Titel nicht stückweise aufploppt
    const imgs = [...document.images].filter((i) => i.getClientRects().length && i.currentSrc);
    await Promise.all(imgs.map((i) => i.decode().catch(() => {})));
    await nextPaint();
    hideSplash();
  })();
}
function hideSplash(now = false) {
  if (splash.out) return;
  const wait = now ? 0 : Math.max(0, SPLASH_MIN - performance.now());
  setTimeout(() => {
    if (splash.out) return;
    splash.out = true;
    rootClass('kit-splash-out');
    setTimeout(() => { rootClass('kit-splash-gone'); splash.finish(); }, 400);
  }, wait);
}
if (!splashWanted()) dropSplash();
else {
  // Im Rahmen: Unser Startbild steht jetzt, das der Rahmenseite darüber kann weg
  if (inKitFrame()) { try { rootClass('kit-splash-gone', parent.document); } catch {} }
  // Mit Handy-Rahmen entscheidet erst Kit.init (Spiele mit phoneFrame: false), bis dahin bleibt das Startbild stehen
  if (!wantsFrame()) startSplash();
}

const KIT_STRINGS = {
  de: {
    'kit.settings': 'Einstellungen',
    'kit.language': 'Sprache',
    'kit.music': 'Musik',
    'kit.sfx': 'Effekte',
    'kit.vibration': 'Vibration',
    'kit.colorblind': 'Farbenblind-Modus',
    'kit.colorblindHint': 'Farben zusätzlich mit Symbolen und Mustern',
    'kit.reduceMotion': 'Animationen reduzieren',
    'kit.reduceMotionHint': 'Weniger Bewegung, kein Wackeln',
    'kit.install': '📲 Als App installieren',
    'kit.done': 'Fertig',
    'kit.reset': 'Fortschritt löschen',
    'kit.removeAds': '🚫 Werbung entfernen – {price}',
    'kit.removeAdsDone': 'Danke! Die Werbung ist weg.',
    'kit.noAdsTitle': 'Lieber ohne Werbung?',
    'kit.noAdsSub': 'Einmal kaufen, kein Abo',
    'kit.stuckTitle': 'Kommst du nicht weiter?',
    'kit.stuckSkip': 'Überspringen',
    'kit.stuckTip': 'Tipp zeigen',
    'kit.rewardVideo': 'Video',
    'kit.restore': 'Käufe wiederherstellen',
    'kit.restoreNone': 'Kein Kauf gefunden',
    'kit.shop': 'Extras',
    'kit.shopBuy': 'Kaufen – {price}',
    'kit.shopHave': 'Gehört dir',
    'kit.shopOnce': 'Einmal kaufen, für immer. Kein Abo.',
    'kit.shopNoAds': 'Nimmt auch die Werbung weg.',
    'kit.shopAsk': 'Noch nicht 18? Frag bitte zuerst deine Eltern.',
    'kit.shopThanks': 'Danke! „{item}“ gehört jetzt dir.',
    'kit.shopPending': 'Die Zahlung steht noch aus. Sobald sie da ist, wird alles von selbst freigeschaltet.',
    'kit.shopOffline': 'Der Store ist gerade nicht erreichbar. Versuch es später noch einmal.',
    'kit.shopFailed': 'Der Kauf hat nicht geklappt. Versuch es später noch einmal.',
    'kit.shopRefunded': '„{item}“ wurde erstattet und ist wieder gesperrt.',
    'kit.restored': 'Deine Käufe sind wieder da.',
    'kit.adConsent': 'Datenschutz-Einstellungen (Werbung)',
    'kit.logEmpty': 'Noch keine Einträge seit dem Start',
    'kit.resetTitle': 'Fortschritt löschen?',
    'kit.resetText': 'Alle Punkte und Fortschritte auf diesem Gerät sind dann weg.',
    'kit.resetYes': 'Ja, löschen',
    'kit.resetNo': 'Behalten',
    'kit.resetDone': 'Fortschritt gelöscht',
    'kit.privacy': 'Datenschutz',
    'kit.imprint': 'Impressum',
    'kit.coffee': '☕ Kaffee spendieren',
    'kit.coffeeLong': '☕ Gefällt dir {name}? Spendier mir einen Kaffee',
    'kit.close': 'Schließen',
    'kit.installTitle': 'Als App installieren',
    'kit.installIos1': 'Tippe unten auf <b>Teilen</b> <span aria-hidden="true">⬆️</span>',
    'kit.installIos2': 'Wähle <b>Zum Home-Bildschirm</b>',
    'kit.installIos3': 'Tippe auf <b>Hinzufügen</b>',
    'kit.installMenu1': 'Öffne das Browser-Menü <span aria-hidden="true">⋮</span> (oder klicke auf das Installieren-Symbol in der Adressleiste)',
    'kit.installMenu2': 'Wähle <b>App installieren</b> oder <b>Zum Startbildschirm hinzufügen</b>',
    'kit.installMac1': 'Klicke oben in der Menüleiste auf <b>Ablage</b> (oder auf <b>Teilen</b>)',
    'kit.installMac2': 'Wähle <b>Zum Dock hinzufügen</b>',
    'kit.installText': '{name} startet dann wie eine App und funktioniert auch offline.',
    'kit.installed': 'Installiert! Viel Spaß.',
    'kit.play': 'App bei Google Play',
    'kit.appStore': 'App im App Store',
    'kit.gotIt': 'Alles klar',
    'kit.madeWith': 'Made with',
    'kit.by': 'by',
  },
  en: {
    'kit.settings': 'Settings',
    'kit.language': 'Language',
    'kit.music': 'Music',
    'kit.sfx': 'Sound effects',
    'kit.vibration': 'Vibration',
    'kit.colorblind': 'Colourblind mode',
    'kit.colorblindHint': 'Colours also shown as symbols and patterns',
    'kit.reduceMotion': 'Reduce animations',
    'kit.reduceMotionHint': 'Less movement, no shaking',
    'kit.install': '📲 Install as app',
    'kit.done': 'Done',
    'kit.reset': 'Delete progress',
    'kit.removeAds': '🚫 Remove ads – {price}',
    'kit.removeAdsDone': 'Thank you! The ads are gone.',
    'kit.noAdsTitle': 'Prefer no ads?',
    'kit.noAdsSub': 'Buy once, no subscription',
    'kit.stuckTitle': 'Stuck on this one?',
    'kit.stuckSkip': 'Skip level',
    'kit.stuckTip': 'Show a hint',
    'kit.rewardVideo': 'Video',
    'kit.restore': 'Restore purchases',
    'kit.restoreNone': 'No purchase found',
    'kit.shop': 'Extras',
    'kit.shopBuy': 'Buy – {price}',
    'kit.shopHave': 'Yours',
    'kit.shopOnce': 'Buy once, keep it forever. No subscription.',
    'kit.shopNoAds': 'Also removes the ads.',
    'kit.shopAsk': 'Under 18? Please ask your parents first.',
    'kit.shopThanks': 'Thank you! “{item}” is yours now.',
    'kit.shopPending': 'Your payment is still pending. Everything unlocks by itself once it arrives.',
    'kit.shopOffline': 'The store can’t be reached right now. Please try again later.',
    'kit.shopFailed': 'The purchase didn’t go through. Please try again later.',
    'kit.shopRefunded': '“{item}” was refunded and is locked again.',
    'kit.restored': 'Your purchases are back.',
    'kit.adConsent': 'Privacy settings (ads)',
    'kit.logEmpty': 'No entries since start',
    'kit.resetTitle': 'Delete progress?',
    'kit.resetText': 'All points and progress on this device will be gone.',
    'kit.resetYes': 'Yes, delete',
    'kit.resetNo': 'Keep it',
    'kit.resetDone': 'Progress deleted',
    'kit.privacy': 'Privacy',
    'kit.imprint': 'Legal notice',
    'kit.coffee': '☕ Buy me a coffee',
    'kit.coffeeLong': '☕ Enjoying {name}? Buy me a coffee',
    'kit.close': 'Close',
    'kit.installTitle': 'Install as app',
    'kit.installIos1': 'Tap <b>Share</b> at the bottom <span aria-hidden="true">⬆️</span>',
    'kit.installIos2': 'Choose <b>Add to Home Screen</b>',
    'kit.installIos3': 'Tap <b>Add</b>',
    'kit.installMenu1': 'Open the browser menu <span aria-hidden="true">⋮</span> (or click the install icon in the address bar)',
    'kit.installMenu2': 'Choose <b>Install app</b> or <b>Add to Home screen</b>',
    'kit.installMac1': 'Click <b>File</b> in the menu bar (or <b>Share</b>)',
    'kit.installMac2': 'Choose <b>Add to Dock</b>',
    'kit.installText': '{name} then starts like an app and also works offline.',
    'kit.installed': 'Installed! Have fun.',
    'kit.play': 'App on Google Play',
    'kit.appStore': 'App on the App Store',
    'kit.gotIt': 'Got it',
    'kit.madeWith': 'Made with',
    'kit.by': 'by',
  },
};

Object.assign(KIT_STRINGS, MORE_STRINGS);

export const LANG_NAMES = { en: 'English', de: 'Deutsch', es: 'Español', fr: 'Français', pt: 'Português', it: 'Italiano', ja: '日本語', ko: '한국어', tr: 'Türkçe', id: 'Bahasa Indonesia', ru: 'Русский', pl: 'Polski', nl: 'Nederlands', zh: '繁體中文', vi: 'Tiếng Việt', th: 'ไทย', ar: 'العربية', hi: 'हिन्दी', uk: 'Українська', sv: 'Svenska' };

// Okabe-Ito: für alle Formen von Farbenblindheit unterscheidbar
export const SAFE_COLORS = ['#E69F00', '#56B4E9', '#009E73', '#F0E442', '#0072B2', '#D55E00', '#CC79A7', '#999999'];
export const SYMBOLS = ['●', '▲', '■', '◆', '★', '✚', '⬢', '✖'];

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const listeners = {};
const prefersReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Gemeinsamer GoatCounter aller Karakuri-Spiele (Aufrufe je Spiel unter /<id>/, Ko-fi-Klicks unter kofi/<id>/)
const GOATCOUNTER = 'https://karakurigames.goatcounter.com/count';
/** Heute als JJJJ-MM-TT in Ortszeit, und wie viele Kalendertage zwischen zwei solchen Tagen liegen */
const localDay = () => new Date().toLocaleDateString('sv');
const dayDiff = (from, to) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 864e5);

const Kit = {
  version: KIT_VERSION,
  config: null,
  lang: 'en',
  languages: KIT_LANGUAGES,
  strings: {},
  settings: null,
  audio: null,
  ready: false,
  /**
   * Erfüllt, sobald das Startbild weg ist (sofort, wenn keins gezeigt wird). Spiele mit Zeitdruck warten darauf.
   * Abfragen heißt zugleich „Spiel steht bereit“: Das Startbild wartet dann nicht mehr auf das Ende von js/game.js.
   */
  get splashDone() { splash.gameFinish(); return splash.done; },

  /**
   * @param {object} cfg
   * @param {string} cfg.id            Eindeutiger Slug, Präfix für den Speicher
   * @param {string} cfg.name          Spielname (für Texte, Rechtliches)
   * @param {string[]} [cfg.languages] Verfügbare Sprachen, jeweils i18n/<lang>.json (Standard: KIT_LANGUAGES)
   * @param {string|false} [cfg.goatcounter] GoatCounter-URL; Standard ist der gemeinsame Zähler aller Karakuri-Spiele, false schaltet ihn ab
   * @param {Array}  [cfg.extraSettings] [{key, label:{de,en}, hint:{de,en}, default:true}]
   * @param {boolean} [cfg.colorblind=true]   false: Spiel transportiert nichts über Farbe, Schalter entfällt
   * @param {boolean} [cfg.reduceMotion=true] false: Spiel hat keine nennenswerte Bewegung, Schalter entfällt
   * @param {Function} [cfg.onReset]   Wird nach „Fortschritt löschen“ aufgerufen
   * @param {object} [cfg.music]       Hintergrundmusik: { bpm, scale, root, mood } (generiert) oder ein Song (siehe README)
   * @param {object} [cfg.sounds]      Eigene Effekte { name: fx-Parameter } → Kit.audio.sfx.name()
   * @param {string} [cfg.audioLatency] Tonpuffer: 'balanced' (Standard, 20 ms Puffer), 'interactive' (kleinster Puffer, nur für Spiele mit Taktgefühl) oder 'playback' (siehe README, „Tonkanal“)
   * @param {boolean} [cfg.phoneFrame=true] false: Spiel ist fürs Querformat gebaut, kein Handy-Rahmen auf breiten Bildschirmen
   * @param {object|false} [cfg.review] Bewertung im Play Store: { wins: 12, days: 2, cooldownDays: 30 } (siehe Kit.review), false: nie
   * @param {false} [cfg.stats] false: Wiederkehr und Fortschritt nicht zählen (siehe Kit.stats)
   * @param {string} [cfg.version] Version des Spiels für die Zählung (ver/…); in der App sonst die Version aus der Werft
   * @param {string} [cfg.rounds] Wie eine Runde im Spiel heißt, für die Werft (round/…), z.B. 'Flüge'; Standard 'Runden'
   * @param {string|false} [cfg.play] Hinweis auf die Android-App: Paketname erzwingen ('dev.wust.spiel') oder false: nie. Standard: Liste von littlelift.games
   */
  async init(cfg) {
    // Breiter Bildschirm: Spiel im Handy-Rahmen neu laden, diese Seite ist nur noch der Rahmen (init kehrt nie zurück)
    if (cfg.phoneFrame !== false && wantsFrame()) { buildFrame(); return new Promise(() => {}); }
    this.framed = inKitFrame();
    document.documentElement.classList.toggle('kit-in-frame', this.framed);
    if (splashWanted()) startSplash(); // Querformat-Spiel ohne Rahmen: Startbild erst jetzt steuern
    this.config = { languages: KIT_LANGUAGES, extraSettings: [], colorblind: true, reduceMotion: true, goatcounter: GOATCOUNTER, ...cfg };
    this.languages = this.config.languages;
    // Für die Wiederkehr-Zählung: Hat dieses Gerät das Spiel schon einmal geöffnet? Nachsehen, bevor das Kit selbst etwas speichert
    let fresh = false;
    try { fresh = !Object.keys(localStorage).some((k) => k.startsWith(`${this.config.id}:`)); } catch {}
    this.app = detectApp();
    this.channel = CHANNELS[this.app] ? this.app : (this.app ? 'play' : 'web');
    document.documentElement.classList.toggle('kit-app', !!this.app);
    document.documentElement.dataset.kitChannel = this.channel;
    const defaults = {
      lang: this.pickLang(),
      music: 60,
      sfx: 80,
      vibration: true,
      colorblind: false,
      reduceMotion: prefersReduced(),
    };
    for (const s of this.config.extraSettings) defaults[s.key] = s.default ?? false;
    const saved = this.store.get('settings', {});
    // Die Sprache folgt dem Browser, bis jemand sie in den Einstellungen selbst wählt (langChosen).
    // So bekommen Spieler neue Sprachen automatisch, statt auf der ersten automatisch gewählten festzuhängen.
    if (!saved.langChosen) delete saved.lang;
    this.settings = { ...defaults, ...saved };
    if (!this.languages.includes(this.settings.lang)) this.settings.lang = this.pickLang();
    // Ohne Schalter: Farbenblind aus, Animationen folgen der Systemeinstellung
    if (this.config.colorblind === false) this.settings.colorblind = false;
    if (this.config.reduceMotion === false) this.settings.reduceMotion = prefersReduced();

    await this.loadStrings(this.settings.lang);
    this.audio = createAudio(() => this.settings, this.config.music, this.config.sounds, { latency: this.config.audioLatency || 'balanced' });
    this.buildUi();
    this.applyChannel();
    this.applySettings();
    this.setupInstall();
    this.registerSw();
    this.loadCounter();
    this.stats.start(fresh);
    this.setupPlayHint();
    this.ads.load();
    this.review.countDay();
    this.ready = true;
    window.Kit = this;
    this.emit('ready');
    // Startbild ausblenden, sobald das Spiel seinen Titelbildschirm fertig aufgebaut hat (siehe hideWhenReady)
    hideWhenReady();
    // Direktlink auf Datenschutz/Impressum (z.B. ?app=play#privacy als Datenschutz-URL im Play Store)
    const h = location.hash.slice(1);
    if (h === 'privacy' || h === 'imprint') this.openDialog(`kit-${h}`);
    return this;
  },

  // ---------- Events (Kit 1.35) ----------
  /**
   * Läuft ein zeitlich begrenztes Event (Weihnachten, Halloween …)? Schaltet sich nach dem Datum des Geräts selbst an und aus,
   * auch offline. from/to: 'JJJJ-MM-TT' läuft einmal (Regelfall, Kit 1.36), 'MM-TT' jedes Jahr wieder. Beide Tage zählen mit,
   * über den Jahreswechsel hinweg erlaubt. Beide Werte als feste Texte in den Aufruf schreiben: Karakuris Eventübersicht liest und ändert sie dort.
   *   const fest = Kit.event('weihnachten', { from: '2026-12-01', to: '2027-01-06' }) ? await import('../events/weihnachten/event.js').catch(() => null) : null;
   * Geht schon vor Kit.init (z.B. für die Musik). Setzt dabei html.kit-event-<name>. Einmal beim Laden fragen und merken.
   * Vorschau: ?event=<name> an, ?event=aus alle aus. In automatischen Browsern (Check, Store-Bilder, Videos) sind Events aus,
   * außer mit ?event=<name>: Sonst käme Weihnachten in Store-Bilder, die das ganze Jahr stehen.
   */
  event(name, { from, to }) {
    const once = [from, to].every((d) => /^\d{4}-\d\d-\d\d$/.test(d));
    if (!once && ![from, to].every((d) => /^\d\d-\d\d$/.test(d))) throw new Error(`Kit.event(${name}): from und to beide als 'JJJJ-MM-TT' oder beide als 'MM-TT' angeben`);
    const force = new URLSearchParams(location.search).get('event');
    const day = once ? localDay() : localDay().slice(5);
    const on = force ? force === name
      : !navigator.webdriver && (once || from <= to ? day >= from && day <= to : day >= from || day <= to);
    document.documentElement.classList.toggle(`kit-event-${name}`, on);
    return on;
  },

  // ---------- Entwicklerzugang (Kit 1.30) ----------
  // Kit.dev({ levels, start, unlockAll, current }) meldet Levelsprung und „Alles freischalten“ an. Das Kit merkt es sich nur
  // (Kit.devApi); genutzt wird es vom Herold beim Aufnehmen im Browser. Im Spiel selbst ändert sich dadurch nichts.
  devApi: null,
  dev(api) { this.devApi = api && typeof api === 'object' ? api : null; },

  // ---------- Speicher (pro Spiel getrennt) ----------
  store: {
    key(k) { return `${Kit.config?.id || 'game'}:${k}`; },
    get(k, def = null) {
      try { const v = localStorage.getItem(this.key(k)); return v == null ? def : JSON.parse(v); } catch { return def; }
    },
    set(k, v) { try { localStorage.setItem(this.key(k), JSON.stringify(v)); } catch {} },
    remove(k) { try { localStorage.removeItem(this.key(k)); } catch {} },
    clearProgress() {
      const prefix = `${Kit.config.id}:`;
      // Einstellungen, der Stand der Bewertungsanfrage (gilt je Installation), der des Play-Hinweises, der Zählung und des Angebots „Ohne Werbung“ bleiben
      const keep = [`${prefix}settings`, `${prefix}review`, `${prefix}play`, `${prefix}stats`, `${prefix}ads`];
      Object.keys(localStorage).filter((k) => k.startsWith(prefix) && !keep.includes(k)).forEach((k) => localStorage.removeItem(k));
    },
  },

  // ---------- Ereignisse ----------
  on(ev, fn) { (listeners[ev] ||= []).push(fn); return () => (listeners[ev] = listeners[ev].filter((f) => f !== fn)); },
  emit(ev, data) { (listeners[ev] || []).forEach((fn) => { try { fn(data); } catch (e) { console.error(e); } }); },

  // ---------- Einstellungen ----------
  get colorblind() { return !!this.settings?.colorblind; },
  get reducedMotion() { return !!this.settings?.reduceMotion; },
  /** 1 bei vollen Animationen, sonst ein kleiner Faktor (z.B. für Partikelzahl, Wackeln) */
  get motion() { return this.reducedMotion ? 0.15 : 1; },
  set(key, value) {
    this.settings[key] = value;
    this.store.set('settings', this.settings);
    this.applySettings();
    this.emit('settings', { key, value, settings: this.settings });
  },
  applySettings() {
    const root = document.documentElement;
    root.classList.toggle('kit-colorblind', this.colorblind);
    root.classList.toggle('kit-reduce-motion', this.reducedMotion);
    root.style.setProperty('--kit-motion', this.reducedMotion ? '0' : '1');
    this.audio?.update();
  },

  // ---------- Sprache ----------
  /** Erste Browsersprache, die das Spiel kann (pt-BR → pt, in → id), sonst Englisch */
  pickLang() {
    const alias = { in: 'id', iw: 'he', nb: 'no' };
    const langs = (navigator.languages?.length ? navigator.languages : [navigator.language || 'en']).map((l) => { const c = String(l).slice(0, 2).toLowerCase(); return alias[c] || c; });
    return langs.find((l) => this.languages.includes(l)) || (this.languages.includes('en') ? 'en' : this.languages[0]);
  },
  async loadStrings(lang) {
    const load = async (l) => { try { const res = await fetch(`i18n/${l}.json`, { cache: 'no-cache' }); return res.ok ? await res.json() : {}; } catch { return {}; } };
    // Fehlt ein Text in der gewählten Sprache, steht dort der englische statt des Schlüssels
    const [game, fallback] = await Promise.all([load(lang), lang === 'en' ? {} : load('en')]);
    this.strings = { ...KIT_STRINGS.en, ...(KIT_STRINGS[lang] || {}), ...fallback, ...game };
    this.lang = lang;
    document.documentElement.lang = lang;
  },
  async setLang(lang) {
    this.settings.lang = lang;
    this.settings.langChosen = true;
    this.store.set('settings', this.settings);
    await this.loadStrings(lang);
    this.translate();
    if (this.app) this.updateAppUi(); // Kaufknöpfe tragen Preis und Namen, translate() kennt sie nicht
    this.rewards.refresh();
    this.emit('lang', lang);
    this.emit('settings', { key: 'lang', value: lang, settings: this.settings });
  },
  /** Text holen, {platzhalter} werden ersetzt. Fehlt ein Schlüssel, kommt der Schlüssel zurück. */
  t(key, vars = {}) {
    let s = this.strings[key];
    if (s == null) { console.warn(`[kit] fehlender Text: ${key} (${this.lang})`); s = key; }
    return String(s).replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? (k === 'name' ? this.config.name : `{${k}}`)));
  },
  /** Übersetzt [data-i18n], [data-i18n-html], [data-i18n-aria], [data-i18n-title], [data-i18n-placeholder] */
  translate(root = document) {
    $$('[data-i18n]', root).forEach((el) => (el.textContent = this.t(el.dataset.i18n)));
    $$('[data-i18n-html]', root).forEach((el) => (el.innerHTML = this.t(el.dataset.i18nHtml)));
    $$('[data-i18n-aria]', root).forEach((el) => el.setAttribute('aria-label', this.t(el.dataset.i18nAria)));
    $$('[data-i18n-title]', root).forEach((el) => el.setAttribute('title', this.t(el.dataset.i18nTitle)));
    $$('[data-i18n-placeholder]', root).forEach((el) => el.setAttribute('placeholder', this.t(el.dataset.i18nPlaceholder)));
    if (this.strings['meta.title']) document.title = this.strings['meta.title'];
    this.renderLegal();
  },

  // ---------- Farbenblind ----------
  /** Farbe i aus der Spielpalette, im Farbenblind-Modus aus der sicheren Palette */
  color(i, palette) {
    const p = this.colorblind || !palette ? SAFE_COLORS : palette;
    return p[i % p.length];
  },
  /** Symbol für Farbe i (im Farbenblind-Modus immer zusätzlich anzeigen) */
  symbol(i) { return SYMBOLS[i % SYMBOLS.length]; },

  // ---------- Feedback ----------
  vibrate(pattern = 12) {
    if (this.settings?.vibration && navigator.vibrate) { try { navigator.vibrate(pattern); } catch {} }
  },
  toast(msg, kind = '', ms = 2200) {
    const el = $('#kit-toast');
    const top = (on) => { // über ein offenes Fenster heben, sonst läge die Meldung unscharf dahinter
      if (!el.showPopover) return;
      if (el.matches('[popover]:popover-open')) el.hidePopover();
      if (on) { el.setAttribute('popover', 'manual'); el.showPopover(); } else el.removeAttribute('popover');
    };
    el.textContent = msg;
    top(!!$('dialog[open]'));
    el.className = `kit-toast show ${kind}`;
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => { el.className = 'kit-toast'; this._toastT = setTimeout(() => top(false), 400); }, ms);
  },
  /**
   * Einstellungen öffnen. „Fortschritt löschen“ gibt es nur vom Titelbildschirm aus (#screen-home oder [data-kit-home]),
   * damit niemand mitten im Spiel aus Versehen alles löscht. Spiele ohne Titelbildschirm zeigen es immer.
   * @param {Element} [from] Geklickter Knopf; ohne ihn zählt, ob der Titelbildschirm gerade aktiv ist
   */
  openSettings(from) {
    this.audio.sfx.click();
    const sel = '#screen-home, [data-kit-home]';
    const homes = $$(sel);
    const atHome = !homes.length || (from?.closest ? !!from.closest(sel) : homes.some((h) => h.classList.contains('active')));
    const reset = $('#kit-settings [data-kit="reset"]');
    if (reset) reset.hidden = !atHome;
    this.openDialog('kit-settings');
  },
  openDialog(id) {
    const d = document.getElementById(id);
    if (d && !d.open) {
      // showModal() fokussiert sonst das erste bedienbare Element. Ist das ein <select> (Sprache) oder Textfeld,
      // klappt iOS sofort die Auswahl bzw. Tastatur auf. Darum bekommt die Überschrift (sonst der erste Inhalt)
      // tabindex=-1 und autofocus; autofocus am <dialog> selbst übergeht Chrome. Ein eigenes [autofocus] hat Vorrang.
      if (!d.querySelector('[autofocus]')) {
        const t = d.querySelector('h1, h2, h3, h4, h5, h6') || d.firstElementChild;
        if (t) {
          if (!t.hasAttribute('tabindex')) t.tabIndex = -1;
          t.setAttribute('autofocus', '');
          t.setAttribute('data-kit-autofocus', '');
        }
      }
      d.showModal();
      // Rückfall: landet der Fokus doch auf einem Auswahl- oder Textfeld, wieder lösen
      const a = document.activeElement;
      if (a !== d && d.contains(a) && a.matches('select, textarea, input:not([type=checkbox], [type=radio], [type=range], [type=button], [type=submit])')) a.blur();
    }
    this.syncDialogClass();
    this.emit('pause', true);
  },
  /**
   * html.kit-dialog-open, solange ein Kit-Dialog (dialog.kit-dialog) offen ist. Spiele pausieren damit ihren
   * Hintergrund (der Schleier hat backdrop-filter), ohne html:has(…), das jede Klassenänderung teuer macht.
   */
  syncDialogClass() {
    document.documentElement.classList.toggle('kit-dialog-open', !!$('dialog.kit-dialog[open]'));
  },
  /**
   * Ruhe beim Nachdenken (Kit.init({ rest: Sekunden }), Standard aus): nach so langer Zeit ohne Eingabe
   * (pointerdown, keydown, wheel) trägt <html> die Klasse kit-resting, Kit.resting ist true und Kit.on('rest', true)
   * meldet es; die nächste Eingabe beendet die Ruhe (Kit.on('rest', false)). Ein einziger Timer, kein Abfragen.
   * Kit.poke() zählt als Eingabe, z.B. wenn das Spiel von selbst etwas Wichtiges zeigt.
   */
  resting: false,
  poke() {
    const s = this.config?.rest;
    if (!(s > 0)) return;
    this._restAt = performance.now() + s * 1000;
    if (this.resting) { this.resting = false; document.documentElement.classList.remove('kit-resting'); this.emit('rest', false); }
    if (!this._restTimer) this._restTimer = setTimeout(() => this._restCheck(), s * 1000);
  },
  _restCheck() {
    this._restTimer = 0;
    const left = this._restAt - performance.now();
    if (left > 30) { this._restTimer = setTimeout(() => this._restCheck(), left); return; }
    this.resting = true;
    document.documentElement.classList.add('kit-resting');
    this.emit('rest', true);
  },
  closeDialog(id) {
    const d = document.getElementById(id);
    if (d?.open) d.close();
  },

  /** Ist etwas auf diesem Vertriebsweg erlaubt? Kit.has('kofi'), Kit.has('ads') … */
  has(feature) { return !!(CHANNELS[this.channel] || CHANNELS.web)[feature]; },
  /** Elemente mit data-kit-feature="…" (auch im Spiel nutzbar) je nach Vertriebsweg ausblenden */
  applyChannel(root = document) {
    $$('[data-kit-feature]', root).forEach((el) => { if (!el.dataset.kitFeature.split(' ').every((f) => this.has(f))) el.hidden = true; });
  },

  // ---------- Oberfläche ----------
  buildUi() {
    const cfg = this.config;
    // Footer in jedes <footer data-kit-footer>
    $$('[data-kit-footer]').forEach((f) => {
      f.classList.add('kit-footer');
      f.innerHTML = `
        <p data-kit-feature="madeWith"><span data-i18n="kit.madeWith"></span> <span class="kit-heart">❤️</span> <span data-i18n="kit.by"></span> <a href="https://littlelift.games/" target="_blank" rel="noopener noreferrer">Little Lift Games</a><span class="kit-install-link" hidden> · <button type="button" data-kit="install" data-i18n="kit.install"></button></span><span class="kit-play-link" hidden> · <a target="_blank" rel="noopener noreferrer" data-kit-play="footer" data-i18n="kit.play"></a></span></p>
        <p class="kit-footer-legal">
          <button type="button" data-kit="privacy" data-i18n="kit.privacy"></button>
          <span aria-hidden="true">·</span>
          <button type="button" data-kit="imprint" data-i18n="kit.imprint"></button>
          <span data-kit-feature="kofi"><span aria-hidden="true">·</span>
          <a href="https://ko-fi.com/tobiaswust" target="_blank" rel="noopener noreferrer" data-kofi="footer" data-i18n="kit.coffee"></a></span>
        </p>`;
    });

    // Zahnrad, falls das Spiel keins hat
    if (!$('[data-kit="settings"]')) {
      const b = document.createElement('button');
      b.className = 'kit-gear kit-gear-floating';
      b.dataset.kit = 'settings';
      b.dataset.i18nAria = 'kit.settings';
      b.innerHTML = gearSvg();
      document.body.append(b);
    }
    $$('[data-kit="settings"]').forEach((b) => { if (!b.innerHTML.trim()) b.innerHTML = gearSvg(); });

    const langOptions = this.languages.map((l) => `<option value="${l}">${LANG_NAMES[l] || l}</option>`).join('');
    const extra = cfg.extraSettings.map((s) => toggleHtml(s.key, `extra.${s.key}`, s.hint ? `extra.${s.key}.hint` : null)).join('');
    for (const s of cfg.extraSettings) {
      for (const l of Object.keys(KIT_STRINGS)) {
        KIT_STRINGS[l][`extra.${s.key}`] = s.label?.[l] ?? s.label?.en ?? s.key;
        if (s.hint) KIT_STRINGS[l][`extra.${s.key}.hint`] = s.hint?.[l] ?? s.hint?.en ?? '';
      }
    }
    this.strings = { ...(KIT_STRINGS[this.lang] || KIT_STRINGS.en), ...this.strings };

    const wrap = document.createElement('div');
    wrap.className = 'kit-root';
    wrap.innerHTML = `
      <dialog class="kit-dialog" id="kit-settings" aria-labelledby="kit-settings-title">
        <form method="dialog" class="kit-card">
          <h2 id="kit-settings-title" data-i18n="kit.settings"></h2>
          <label class="kit-row"><span data-i18n="kit.language"></span>
            <select id="kit-set-lang" class="kit-select">${langOptions}</select></label>
          <label class="kit-row kit-slider"><span data-i18n="kit.music"></span>
            <input type="range" min="0" max="100" step="5" id="kit-set-music"><output id="kit-out-music"></output></label>
          <label class="kit-row kit-slider"><span data-i18n="kit.sfx"></span>
            <input type="range" min="0" max="100" step="5" id="kit-set-sfx"><output id="kit-out-sfx"></output></label>
          ${'vibrate' in navigator ? toggleHtml('vibration', 'kit.vibration') : ''}
          ${cfg.colorblind !== false ? toggleHtml('colorblind', 'kit.colorblind', 'kit.colorblindHint') : ''}
          ${cfg.reduceMotion !== false ? toggleHtml('reduceMotion', 'kit.reduceMotion', 'kit.reduceMotionHint') : ''}
          ${extra}
          <a class="kit-btn kit-btn-light kit-play-btn" target="_blank" rel="noopener noreferrer" data-kit-play="settings" hidden>${PLAY_LOGO}<span data-i18n="kit.play"></span></a>
          <button type="button" class="kit-btn kit-btn-light kit-install-btn" data-kit="install" hidden data-i18n="kit.install"></button>
          <button type="button" class="kit-btn kit-btn-light kit-remove-ads" data-kit="remove-ads" hidden></button>
          <button type="button" class="kit-btn kit-btn-light kit-shop-btn" data-kit="shop" data-i18n="kit.shop" hidden></button>
          <p class="kit-shop-note" role="status" hidden></p>
          <button class="kit-btn kit-btn-primary" value="done" data-i18n="kit.done"></button>
          <button type="button" class="kit-link-btn" data-kit="reset" data-i18n="kit.reset"></button>
          <span class="kit-app-links" hidden><button type="button" class="kit-link-btn" data-kit="restore" data-i18n="kit.restore" hidden></button><button type="button" class="kit-link-btn" data-kit="ad-consent" data-i18n="kit.adConsent" hidden></button></span>
          <button type="button" class="kit-link-btn kit-app-info" data-kit="app-info" hidden></button>
          <pre class="kit-app-log" hidden></pre>
          <p class="kit-settings-legal"><span data-kit-feature="madeWith"><span data-i18n="kit.madeWith"></span> ❤️ <span data-i18n="kit.by"></span> <a href="https://littlelift.games/" target="_blank" rel="noopener noreferrer">Little Lift Games</a> · </span><button type="button" data-kit="privacy" data-i18n="kit.privacy"></button> · <button type="button" data-kit="imprint" data-i18n="kit.imprint"></button><span data-kit-feature="kofi"><br><a class="kit-kofi" href="https://ko-fi.com/tobiaswust" target="_blank" rel="noopener noreferrer" data-kofi="settings" data-i18n="kit.coffeeLong"></a></span></p>
        </form>
      </dialog>
      <dialog class="kit-dialog" id="kit-shop" aria-labelledby="kit-shop-title">
        <form method="dialog" class="kit-card">
          <h2 id="kit-shop-title" data-i18n="kit.shop"></h2>
          <div class="kit-shop-list"></div>
          <p class="kit-shop-note" role="status" hidden></p>
          <p class="kit-shop-fair"><span data-i18n="kit.shopOnce"></span> <span data-i18n="kit.shopAsk"></span></p>
          <button class="kit-btn kit-btn-light" value="close" data-i18n="kit.close"></button>
          <button type="button" class="kit-link-btn" data-kit="restore" data-i18n="kit.restore"></button>
        </form>
      </dialog>
      <dialog class="kit-dialog" id="kit-reset">
        <form method="dialog" class="kit-card">
          <h2 data-i18n="kit.resetTitle"></h2>
          <p data-i18n="kit.resetText"></p>
          <button type="button" class="kit-btn kit-btn-primary" data-kit="reset-confirm" data-i18n="kit.resetYes"></button>
          <button class="kit-btn kit-btn-light" data-i18n="kit.resetNo"></button>
        </form>
      </dialog>
      <dialog class="kit-dialog" id="kit-install">
        <form method="dialog" class="kit-card">
          <h2 data-i18n="kit.installTitle"></h2>
          <ol class="kit-install-steps" id="kit-install-steps"></ol>
          <p data-i18n="kit.installText"></p>
          <button class="kit-btn kit-btn-primary" data-i18n="kit.gotIt"></button>
        </form>
      </dialog>
      <dialog class="kit-dialog" id="kit-privacy"><form method="dialog" class="kit-card kit-legal-card"><div class="kit-legal" id="kit-privacy-body"></div><button class="kit-btn kit-btn-light" data-i18n="kit.close"></button></form></dialog>
      <dialog class="kit-dialog" id="kit-imprint"><form method="dialog" class="kit-card kit-legal-card"><div class="kit-legal" id="kit-imprint-body"></div><button class="kit-btn kit-btn-light" data-i18n="kit.close"></button></form></dialog>
      <div class="kit-toast" id="kit-toast" role="status" aria-live="polite"></div>`;
    document.body.append(wrap);

    // Werte setzen
    const s = this.settings;
    $('#kit-set-lang').value = this.lang;
    for (const k of ['music', 'sfx']) {
      const input = $(`#kit-set-${k}`), out = $(`#kit-out-${k}`);
      input.value = s[k]; out.textContent = s[k];
      input.addEventListener('input', () => { out.textContent = input.value; this.set(k, +input.value); });
      input.addEventListener('change', () => this.audio.sfx.click());
    }
    $$('input[data-kit-setting]').forEach((cb) => {
      cb.checked = !!s[cb.dataset.kitSetting];
      cb.addEventListener('change', () => { this.set(cb.dataset.kitSetting, cb.checked); this.audio.sfx.toggle(cb.checked); });
    });
    $('#kit-set-lang').addEventListener('change', (e) => this.setLang(e.target.value));

    // close und toggle steigen nicht auf, kommen in der Capture-Phase aber an. So zählen auch Dialoge des Spiels
    // mit class="kit-dialog", die es selbst per showModal() öffnet (toggle an Dialogen: Chrome 132+, Safari 26+)
    for (const ev of ['close', 'toggle']) document.addEventListener(ev, (e) => { if (e.target instanceof HTMLDialogElement) this.syncDialogClass(); }, true);
    $$('dialog.kit-dialog').forEach((d) => {
      d.addEventListener('close', () => { if (!$$('dialog.kit-dialog').some((x) => x.open)) this.emit('pause', false); });
      d.addEventListener('click', (e) => { if (e.target === d) d.close(); }); // Klick neben die Karte schließt
    });

    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-kit]');
      if (!el) return;
      const a = el.dataset.kit;
      if (a === 'settings') this.openSettings(el);
      else if (a === 'privacy' || a === 'imprint') { this.audio.sfx.click(); this.openDialog(`kit-${a}`); }
      else if (a === 'install') this.install();
      else if (a === 'play-dismiss') this.dismissPlayHint(14);
      else if (a === 'remove-ads') this.buyRemoveAds();
      else if (a === 'restore') this.restorePurchases();
      else if (a === 'shop') { this.audio.sfx.click(); this.closeDialog('kit-settings'); this.shop.open(); }
      else if (a === 'shop-buy') this.shop.buy(el.dataset.id);
      else if (a === 'ad-consent') window.Werft?.privacy.open();
      else if (a === 'app-info') {
        const pre = $('.kit-app-log');
        pre.hidden = !pre.hidden;
        const W = window.Werft;
        if (!pre.hidden) pre.textContent = [`Build ${W?.config?.build || '?'} · Werft ${W?.version || '?'} · Kit ${KIT_VERSION}`, ...(W?.log?.length ? W.log : [this.t('kit.logEmpty')])].join('\n');
      }
      else if (a === 'reset') { this.closeDialog('kit-settings'); this.openDialog('kit-reset'); }
      else if (a === 'reset-confirm') {
        this.store.clearProgress();
        this.closeDialog('kit-reset');
        this.config.onReset?.();
        this.emit('reset');
        // Neu laden: so steht jedes Spiel danach auf dem Titelbildschirm, statt mit gelöschtem Stand mitten im Level
        // zu hängen. Die Bestätigung zeigt der neue Start (Merker im sessionStorage).
        try { sessionStorage.setItem('kit:resetDone', '1'); } catch {}
        location.reload();
      }
    });
    try {
      if (sessionStorage.getItem('kit:resetDone')) {
        sessionStorage.removeItem('kit:resetDone');
        this.toast(this.t('kit.resetDone'));
      }
    } catch {}

    // Audio erst nach erster Geste
    const unlock = () => { this.audio.unlock(); removeEventListener('pointerdown', unlock); removeEventListener('keydown', unlock); };
    addEventListener('pointerdown', unlock);
    addEventListener('keydown', unlock);
    document.addEventListener('visibilitychange', () => this.audio.setHidden(document.hidden));
    // Jede Eingabe weckt den schlafenden AudioContext schon beim Berühren (vor dem click, der meist den Klang
    // auslöst) und beendet die Ruhe (Kit.init({ rest }))
    const touched = () => { this.audio.wake(); this.poke(); };
    for (const ev of ['pointerdown', 'keydown', 'wheel']) addEventListener(ev, touched, { capture: true, passive: true });
    this.poke();

    this.translate();
  },

  renderLegal() {
    const p = $('#kit-privacy-body'), i = $('#kit-imprint-body');
    if (!p) return;
    const W = window.Werft;
    const listing = !W?.app && !!this.app; // ?app=play im Browser: vollständiger App-Text für den Store-Eintrag
    const ads = listing || !!(W?.app && W.config?.admob);
    const purchase = listing || !!(W?.app && (W.config?.removeAds || W.config?.products?.length));
    const html = legalHtml(this.lang, this.config.name, !!this.config.goatcounter, { app: !!this.app, ads, purchase, store: this.channel });
    p.innerHTML = html.privacy;
    i.innerHTML = html.imprint;
  },

  // ---------- Installieren ----------
  // Der Knopf ist immer sichtbar, außer das Spiel läuft schon als App.
  // Gibt der Browser ein Installations-Angebot (Chrome/Edge/Android), nutzen wir es,
  // sonst zeigen wir eine Anleitung passend zur Plattform.
  setupInstall() {
    const ua = navigator.userAgent;
    const isIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isMacSafari = !isIOS && /Macintosh/.test(ua) && /Safari\//.test(ua) && !/Chrome|Chromium|Edg|Firefox|OPR/.test(ua);
    this._installSteps = isIOS ? ['kit.installIos1', 'kit.installIos2', 'kit.installIos3']
      : isMacSafari ? ['kit.installMac1', 'kit.installMac2']
      : ['kit.installMenu1', 'kit.installMenu2'];
    const mq = matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)');
    let installed = false;
    const update = () => {
      const standalone = mq.matches || navigator.standalone || installed || !this.has('install'); // in der Play-Store-App gibt es nichts zu installieren
      $$('.kit-install-link, .kit-install-btn').forEach((el) => (el.hidden = !!standalone));
    };
    mq.addEventListener?.('change', update);
    const host = this.framed ? parent : window; // im Handy-Rahmen kommt das Ereignis bei der Rahmenseite an
    this._installPrompt = host.kitInstallPrompt || null;
    host.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this._installPrompt = e; update(); });
    addEventListener('appinstalled', () => { this._installPrompt = null; installed = true; update(); this.toast(this.t('kit.installed'), 'good'); });
    this._updateInstall = update;
    update();
  },
  async install() {
    if (this._installPrompt) {
      const p = this._installPrompt; this._installPrompt = null;
      p.prompt(); await p.userChoice.catch(() => {});
      this._updateInstall();
      return;
    }
    const ol = $('#kit-install-steps');
    ol.innerHTML = this._installSteps.map((k) => `<li data-i18n-html="${k}"></li>`).join('');
    this.translate(ol);
    this.closeDialog('kit-settings');
    this.openDialog('kit-install');
  },

  // ---------- Hinweis auf die App bei Google Play und im App Store (Kit 1.17, 1.23) ----------
  // Im Browser sind die Spiele werbefrei, Einnahmen bringt nur die App. Darum sehen Besucher im Browser und in der
  // installierten Web-App, dass es das Spiel als App gibt: auf Android bei Google Play, auf iPhone und iPad im App Store.
  // Ein Link im Footer (statt „Als App installieren“), ein Knopf in den Einstellungen und, nur im Browser, ein Hinweis
  // beim Start. Nie in der App selbst, nie am Desktop. Kit.init({ play: false }) schaltet alles ab,
  // play: { banner: false } nur den Hinweis beim Start.
  // Zum Testen: ?kit-play=dev.wust.spiel (Google Play) bzw. ?kit-apple=1234567890 (App Store) zeigt alles auf jedem Gerät
  // und bei jedem Laden, ?kit-play=0 nie.
  async setupPlayHint() {
    const qs = new URLSearchParams(location.search);
    const q = qs.get('kit-play'), qa = qs.get('kit-apple');
    const cfg = this.config.play;
    if (q === '0' || cfg === false || !this.has('playHint')) return;
    const ios = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const store = qa ? 'apple' : q ? 'play' : /Android/i.test(navigator.userAgent) ? 'play' : ios ? 'apple' : null;
    if (!store) return;
    const id = store === 'play'
      ? q || (typeof cfg === 'string' ? cfg : cfg?.id) || await this.playLookup()
      : qa || cfg?.apple || await this.storeLookup('itunes');
    if (!id || !(store === 'play' ? /^[\w.]+$/ : /^\d+$/).test(id)) return;
    this.storeKind = store;
    // Herkunft für die Store-Berichte (Werft, Store-Leistung nach utm_source bzw. Kampagne „ct“)
    if (store === 'play') {
      this.playId = id;
      this.playUrl = `https://play.google.com/store/apps/details?id=${id}&referrer=${encodeURIComponent('utm_source=browsergame&utm_medium=web&utm_campaign=littlelift')}`;
    } else {
      this.appleId = id;
      this.playUrl = `https://apps.apple.com/app/id${id}?ct=browsergame&mt=8`;
    }
    const label = store === 'play' ? 'kit.play' : 'kit.appStore';
    const logo = store === 'play' ? PLAY_LOGO : APPLE_LOGO;
    document.documentElement.classList.add('kit-has-play', `kit-has-${store}`);
    $$('[data-kit-play]').forEach((a) => (a.href = this.playUrl));
    $$('.kit-play-link a, .kit-play-btn span').forEach((el) => { el.dataset.i18n = label; });
    $$('.kit-play-btn .kit-play-logo').forEach((el) => { el.outerHTML = logo; });
    this.translate(document);
    $$('.kit-play-link, .kit-play-btn').forEach((el) => (el.hidden = false));
    // Klicks zählen (play|appstore/<spiel-id>/<banner|footer|settings>); wer zum Store geht, sieht den Hinweis 14 Tage nicht mehr
    document.addEventListener('click', (e) => {
      const a = e.target.closest?.('[data-kit-play]');
      if (!a) return;
      this.countPlayHint(a.dataset.kitPlay);
      this.countGo(a.dataset.kitPlay);
      this.dismissPlayHint(14);
    }, true);

    // Hinweis beim Start: höchstens einmal am Tag, nicht in der installierten Web-App, nicht in der Ruhezeit nach dem Kreuz
    if (cfg?.banner === false) return; // das Spiel zeigt den Hinweis an eigener Stelle
    const today = new Date().toISOString().slice(0, 10);
    const st = this.store.get('play', {});
    const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches || navigator.standalone;
    if (!q && !qa && (standalone || st.shown === today || (st.snooze || '') > today)) return;
    await splash.done;
    const el = document.createElement('aside');
    el.className = 'kit-play-hint';
    el.innerHTML = `${logo}
      <a class="kit-btn kit-btn-primary" target="_blank" rel="noopener noreferrer" data-kit-play="banner" href="${this.playUrl}" data-i18n="${label}"></a>
      <button type="button" class="kit-play-hint-close" data-kit="play-dismiss" data-i18n-aria="kit.close">×</button>`;
    document.body.append(el);
    this.translate(el);
    this._playHint = el;
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
    this.store.set('play', { ...this.store.get('play', {}), shown: today });
    this.countPlayHint('shown');
    // Der Hinweis gehört zum Startbildschirm: Der erste Tipp ins Spiel blendet ihn aus (ohne Ruhezeit)
    setTimeout(() => {
      const away = (e) => { if (el.contains(e.target)) return; removeEventListener('pointerdown', away, true); this.dismissPlayHint(0); };
      addEventListener('pointerdown', away, true);
    }, 600);
  },
  /** Store-App aus dem eigenen Manifest (related_applications; „play“ oder „itunes“, trägt Karakuri beim Deploy ein) */
  async storeLookup(platform) {
    try {
      const link = document.querySelector('link[rel="manifest"]');
      if (!link) return null;
      const apps = (await (await fetch(link.href)).json()).related_applications || [];
      return apps.find((a) => a.platform === platform && a.id)?.id || null;
    } catch { return null; }
  },
  /**
   * Paketname der Android-App dieses Spiels. Zuerst aus dem eigenen Manifest (storeLookup): gleiche Adresse wie das Spiel,
   * offline aus dem Service Worker, kein Abruf bei einer fremden Seite. Sonst aus der Liste von littlelift.games (für Spiele,
   * die seit dem Gang in den Play Store nicht neu deployt wurden; Netzfilter in Schulen und Firmen sperren .games-Seiten oft):
   * höchstens einmal am Tag, ohne Treffer stündlich, offline aus dem Speicher.
   */
  async playLookup() {
    const own = await this.storeLookup('play');
    if (own) return own;
    const st = this.store.get('play', {});
    if (st.at && Date.now() - st.at < (st.id ? 864e5 : 36e5)) return st.id || null;
    try {
      const r = await fetch(PLAY_LIST, { cache: 'no-cache' });
      if (!r.ok) throw new Error(String(r.status));
      const id = (await r.json())[this.config.id] || null;
      this.store.set('play', { ...this.store.get('play', {}), id, at: Date.now() });
      return id;
    } catch { return st.id || null; }
  },
  /** Hinweis ausblenden; days > 0: so lange nicht wieder zeigen */
  dismissPlayHint(days = 0) {
    if (days > 0) this.store.set('play', { ...this.store.get('play', {}), snooze: new Date(Date.now() + days * 864e5).toISOString().slice(0, 10) });
    const el = this._playHint;
    if (!el) return;
    this._playHint = null;
    el.classList.remove('show');
    setTimeout(() => el.remove(), 350);
  },
  /** play/<spiel-id>/<wo> (Google Play) bzw. appstore/<spiel-id>/<wo> (App Store) für Klicks, …/shown, wenn der Hinweis beim Start erscheint (höchstens einmal am Tag) */
  /**
   * Klick auf Google Play zusätzlich bei littlelift.games/go melden (Kit 1.26): Dort laufen alle Links des Studios zusammen
   * (Herold → Zahlen → Links, src=browsergame, c = wo geklickt wurde). Der Link selbst bleibt direkt, damit er
   * auch hinter Netzfiltern geht; die Meldung ist ein Versuch nebenbei (keepalive, Fehler egal). Nicht in der App.
   */
  countGo(where) {
    if (this.storeKind !== 'play' || !this.playId || !this.config.id || window.Werft?.app) return;
    const q = new URLSearchParams({ src: 'browsergame', m: 'web', c: String(where || 'link'), p: this.playId, count: '1' });
    try { fetch(`${GO_URL}${encodeURIComponent(this.config.id)}?${q}`, { mode: 'no-cors', keepalive: true, credentials: 'omit' }).catch(() => {}); } catch { /* egal */ }
  },
  countPlayHint(where) {
    const id = this.config.id || 'game';
    const apple = this.storeKind === 'apple';
    const name = apple ? 'App Store' : 'Google Play';
    this.countEvent(`${apple ? 'appstore' : 'play'}/${id}/${where}`, this.countTitle(where === 'shown' ? `${name}-Hinweis gezeigt` : `Klick auf ${name} (${where})`));
  },

  registerSw() {
    if (window.Werft?.app) return; // in der App liegen die Dateien schon lokal
    if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  },

  // ---------- Werbepausen und „Werbung entfernen“ (nur in der Android-App aus der Werft) ----------
  // Das Spiel meldet nur natürliche Pausen: await Kit.ads.break('level-done').
  // Im Browser (Website, games.wust.dev) gibt es window.Werft nicht oder mit app=false: nie Werbung, kein Kauf-Knopf.
  // In der App zeigt werft.js über AdMob ein Interstitial, hält Abstände ein und lässt es weg, wenn „Werbung entfernen“ gekauft ist.
  ads: {
    get enabled() { return !!(Kit.has('ads') && window.Werft?.app && window.Werft.ads.enabled && !window.Werft.removeAds.owned); },
    async load() {
      const W = window.Werft;
      if (!Kit.app || !W?.app) return;
      Kit.shop.listen(W);
      await W.ready;
      W.on('change', () => Kit.updateAppUi());
      Kit.updateAppUi();
      Kit.shop.start();
    },
    /**
     * Natürliche Pause im Spiel (Level geschafft, nach Game Over vor dem Neustart). Nie mitten im Spiel, nie beim Start.
     * Gibt { shown } zurück, sobald es weitergehen kann; ohne Werbung sofort.
     */
    async break(name = 'break') {
      if (!this.enabled) return { shown: false };
      const r = await window.Werft.ads.break(name, {
        // _lastAt schon hier: Meldet das Spiel seinen Bewertungsmoment, während die Anzeige läuft, fragt das Kit nicht mitten hinein
        beforeAd: () => { this._lastAt = Date.now(); Kit.audio?.setHidden(true); Kit.emit('pause', true); },
        // Ist der Ergebnis-Bildschirm selbst ein Kit-Dialog, bleibt das Spiel dahinter in Pause
        afterAd: () => { Kit.audio?.setHidden(document.hidden); Kit.emit('pause', !!$('dialog.kit-dialog[open]')); },
      });
      if (r?.shown) {
        this._lastAt = Date.now();
        // Nur fremde Werbung zählt für das Angebot „Ohne Werbung“, unsere eigene Karte (promo) nicht
        if (!r.promo) Kit.store.set('ads', { ...this.state, seen: this.state.seen + 1 });
      }
      return r;
    },

    // ---------- Werbepause auf dem Ergebnis-Bildschirm und Angebot „Ohne Werbung“ (Kit 1.37) ----------
    /** Gemerkt je Gerät: gezeigte AdMob-Anzeigen, Angebote „Ohne Werbung“ (Anzahl, letzter Tag, Anzeigenstand beim letzten) */
    get state() { return { seen: 0, offers: 0, day: '', at: 0, ...Kit.store.get('ads', {}) }; },
    /**
     * Ist eine Werbepause fällig? werft.js ab 19 sagt es selbst. Ältere kennen die Frage nicht: dann rechnet das Kit mit denselben
     * Abständen aus werft.json nach. Sonst ruhte der Ergebnis-Bildschirm nach jedem Level, auch wenn gar keine Werbung kommt.
     */
    due(W = window.Werft) {
      if (W.ads.due) return !!W.ads.due(true);
      const c = W.config?.admob || {};
      return performance.now() >= (c.firstAfter || 60) * 1000 && Date.now() - (this._lastAt || 0) >= (c.minInterval || 150) * 1000;
    },
    /**
     * Ergebnis-Bildschirm ist da (Level geschafft, Runde vorbei): Hier kommt die Werbung, BEVOR der Spieler auf „Weiter“ tippt.
     * „Weiter“ startet das nächste Level danach sofort, ohne break(). Google Play verbietet Werbung am Anfang eines Levels und
     * nach einem Tipp, der etwas anderes auslösen soll.
     *   showWinPanel();
     *   Kit.ads.result('level-done', { panel: '#win', next: '#win-next', slot: '#win-offer' });
     * Ist eine Anzeige fällig, ruht `panel` kurz (settle ms: Sterne und Zahlen ausspielen lassen, und kein Tipp trifft aus
     * Versehen die Anzeige), dann kommt sie, dann geht alles wieder. Ist keine fällig, passiert nichts und nichts wartet.
     * Danach vielleicht das Angebot „Ohne Werbung“ in `slot` (leeres Element im Panel; ohne slot schwebt es oben).
     * Schließt das Spiel das Panel vorher, fällt beides aus. Fragt das Kit gerade nach einer Bewertung, auch.
     * Gibt { shown, offer } zurück; das Spiel muss nicht darauf warten.
     */
    async result(name = 'result', { panel = null, next = null, slot = null, settle = 1400 } = {}) {
      const W = window.Werft, out = { shown: false, offer: false };
      if (!Kit.app || !W?.app) return out;
      const box = pick1(panel), btn = pick1(next), hold = [box || btn].filter(Boolean);
      const run = (this._run = (this._run || 0) + 1);
      // Noch da? Liegt inzwischen ein anderer Dialog darüber (Einstellungen), kommt nichts. Das Panel darf selbst ein Dialog sein.
      const covered = () => $$('dialog.kit-dialog[open]').some((d) => !hold.some((el) => el.contains(d) || d.contains(el)));
      const there = () => run === this._run && !document.hidden && !covered() && hold.every((el) => visible(el));
      this.closeOffer();
      if (this.enabled && !Kit.review.near() && this.due(W)) {
        // Alle Knöpfe, die ruhen, sind auch blass („Nochmal“, „Menü“), sonst verschluckt einer davon einen Tipp ohne Zeichen
        const pale = new Set([btn, ...(box ? $$('button, a', box) : [])].filter(Boolean));
        const free = () => { for (const el of hold) el.inert = false; for (const el of pale) el.classList.remove('kit-hold'); };
        for (const el of hold) el.inert = true;
        for (const el of pale) el.classList.add('kit-hold');
        try {
          await wait(settle);
          if (there() && !Kit.review.near()) {
            const r = await this.break(name);
            out.shown = !!r?.shown;
          }
          if (out.shown) {
            // Das Angebot kommt genau, wenn die Anzeige zugeht, solange noch alles ruht: So verschiebt sich nichts unter dem Finger.
            // Manche Geräte melden „zu“, bevor die App wieder als sichtbar gilt: kurz darauf warten, sonst fiele das Angebot aus
            for (let i = 0; document.hidden && i < 15; i++) await wait(100);
            out.offer = there() && this.offer(slot);
            await wait(500); // der Tipp auf das × der Anzeige soll nicht noch „Weiter“ treffen
          }
        } finally { free(); }
      } else if (there()) out.offer = this.offer(slot); // Werbung kam an anderer Stelle (break)
      return out;
    },
    /** Darf das Angebot jetzt kommen? Ab der 2. gesehenen Anzeige, höchstens einmal am Tag, nach jedem Wegtippen mit mehr Abstand */
    get offerDue() {
      const o = Kit.config?.removeAdsOffer, W = window.Werft, s = this.state;
      if (o === false || !this.enabled || !Kit.has('removeAds') || !W.removeAds.available || !W.removeAds.price) return false;
      if (s.seen < (o?.after ?? 2) || s.seen <= s.at || Kit.review.near()) return false; // seit dem letzten Angebot kam keine Werbung: nicht wieder fragen
      const days = s.day ? dayDiff(s.day, localDay()) : Infinity;
      return days < 0 || days >= OFFER_GAPS[Math.min(s.offers, OFFER_GAPS.length - 1)];
    },
    /** Ruhige Zeile „Lieber ohne Werbung? · Preis“ zeigen, wenn sie fällig ist. true = gezeigt. Preis kommt aus dem Store. */
    offer(slot = null) {
      if (!this.offerDue) return false;
      const s = this.state, count = (what) => Kit.countOffer('remove-ads', what);
      Kit.store.set('ads', { ...s, offers: s.offers + 1, day: localDay(), at: s.seen });
      this._offer = offerRow({
        slot, title: Kit.t('kit.noAdsTitle'), sub: Kit.t('kit.noAdsSub'), action: window.Werft.removeAds.price,
        label: Kit.t('kit.removeAds').replace('{price}', window.Werft.removeAds.price),
        onClose: () => count('close'),
        onAction: async (row) => {
          count('tap');
          await Kit.buyRemoveAds();
          if (window.Werft.removeAds.owned) { count('done'); row.close(); }
        },
      });
      count('shown');
      return true;
    },
    closeOffer() { this._offer?.close(); this._offer = null; },
  },

  // ---------- Einmalkäufe (Kit 1.38, werft.js 20) ----------
  // „Werbung entfernen“ und weitere Käufe aus store.json „products“. Was ein Kauf bringt, steht als Daten in Kit.init:
  //   Kit.init({ …, products: [{ id: 'own_cat', image: 'assets/katze.webp', name: { de, en }, text: { de, en } }] })
  //   (oder nameKey/textKey mit Schlüsseln aus i18n/, image auch als Funktion)
  // Kaufen, Wiederherstellen, Meldungen und das Fenster „Extras“ macht das Kit. Das Spiel fragt nur Kit.shop.owned('own_cat') und
  // zeichnet neu bei Kit.on('shop'). Preise kommen immer aus dem Store: ohne Store kein Preis und kein Kaufknopf.
  shop: {
    _news: null,
    _adFree: null,
    /** Einträge aus Kit.init({ products }) */
    get items() { return Array.isArray(Kit.config?.products) ? Kit.config.products : []; },
    /** Kauf des Stores: Werft.products (ab 20), sonst Werft.removeAds. null im Browser */
    _raw(id) {
      const W = window.Werft;
      if (!Kit.app || !W?.app || !Kit.has('removeAds')) return null;
      return W.products?.[id] || (id === 'remove_ads' ? W.removeAds : null);
    },
    /** Ein Kauf: { id, name, text, image, available, owned, pending, price, removesAds }. price ist null, solange der Store keinen nennt */
    get(id) {
      const p = this._raw(id), x = this.items.find((i) => i.id === id) || {}, ads = id === 'remove_ads';
      const say = (v) => (typeof v === 'string' ? v : v?.[Kit.lang] ?? v?.en ?? v?.de ?? '');
      return {
        id, image: (typeof x.image === 'function' ? x.image() : x.image) || null, text: x.textKey ? Kit.t(x.textKey) : say(x.text), removesAds: ads || !!p?.removesAds,
        name: (x.nameKey ? Kit.t(x.nameKey) : say(x.name)) || (ads ? Kit.t('kit.removeAds').replace(/\s*[–-]\s*\{price\}|\{price\}/, '').replace('🚫', '').trim() : p?.title || id),
        available: !!(p?.available && p.price), owned: !!p?.owned, pending: !!p?.pending, price: p?.price || null,
      };
    },
    /** Gehört der Kauf dem Spieler? Auch ohne Netz, die Werft merkt es sich auf dem Gerät */
    owned(id) { return !!this._raw(id)?.owned; },
    /** Alles fürs Fenster „Extras“: die Käufe des Spiels, dazu „Werbung entfernen“, solange noch Werbung läuft (oder wenn gekauft) */
    list() {
      const own = this.items.some((x) => x.id === 'remove_ads') ? null : this.get('remove_ads');
      return [...this.items.map((x) => this.get(x.id)), ...(own && (own.owned || (own.available && !window.Werft.removeAds.owned)) ? [own] : [])];
    },
    /** Fenster „Extras“ öffnen. Nur nach einem Tipp des Spielers aufrufen, nie von selbst */
    open(from = '') {
      if (!this.list().some((x) => x.available || x.owned)) return false;
      this.note(''); this.render(); Kit.openDialog('kit-shop');
      Kit.countOffer(`shop${from ? `-${from}` : ''}`, 'shown');
      return true;
    },
    render() {
      const box = $('#kit-shop .kit-shop-list');
      if (!box || !Kit.app) return;
      box.replaceChildren(...this.list().filter((x) => x.available || x.owned || x.pending).map((x) => {
        const el = document.createElement('article');
        el.className = `kit-shop-item${x.owned ? ' owned' : ''}`;
        el.innerHTML = '<div class="kit-shop-text"><b></b><span></span><small></small></div>';
        if (x.image) { const img = new Image(); img.src = x.image; img.alt = ''; el.prepend(img); }
        $('b', el).textContent = x.name; $('span', el).textContent = x.text;
        $('small', el).textContent = x.removesAds && x.id !== 'remove_ads' ? Kit.t('kit.shopNoAds') : '';
        for (const e of $$('span, small', el)) if (!e.textContent) e.remove();
        if (x.owned) { const ok = document.createElement('strong'); ok.className = 'kit-shop-have'; ok.textContent = `✓ ${Kit.t('kit.shopHave')}`; el.append(ok); }
        else if (x.pending) { const p = document.createElement('p'); p.className = 'kit-shop-wait'; p.textContent = Kit.t('kit.shopPending'); el.append(p); }
        else {
          const b = document.createElement('button');
          b.type = 'button'; b.className = 'kit-btn kit-btn-primary'; b.dataset.kit = 'shop-buy'; b.dataset.id = x.id; b.disabled = !!this._busy;
          b.textContent = Kit.t('kit.shopBuy', { price: x.price }); el.append(b);
        }
        return el;
      }));
    },
    /** Meldung im offenen Kit-Fenster (Extras, Einstellungen), sonst als Toast. Leer = weg */
    note(text, kind = '') {
      const inside = $('dialog.kit-dialog[open] .kit-shop-note');
      for (const el of $$('.kit-shop-note')) { el.hidden = el !== inside || !text; el.textContent = el === inside ? text : ''; el.dataset.kind = kind; }
      if (text && !inside) Kit.toast(text, kind, Math.max(2200, text.length * 65)); // lange Sätze stehen länger
    },
    /**
     * Kaufen. { owned, status }: 'owned', 'cancelled', 'pending', 'offline', 'failed' oder 'busy'. Das Kit sagt dem Spieler, was los ist;
     * nach „Abbrechen“ sagt es nichts und fragt nicht nach.
     */
    async buy(id) {
      const p = this._raw(id);
      if (!p?.buy || this._busy) return { owned: !!p?.owned, status: this._busy ? 'busy' : 'failed' };
      this._busy = true; this.note(''); this.render();
      if (id !== 'remove_ads') Kit.countOffer(id, 'tap');
      const r = await Promise.resolve(p.buy()).catch(() => null);
      this._busy = false;
      const owned = !!(r?.owned || p.owned), status = owned ? 'owned' : r?.status || 'cancelled'; // Werft bis 19 nennt keinen Grund
      if (owned) this.note(id === 'remove_ads' ? Kit.t('kit.removeAdsDone') : Kit.t('kit.shopThanks', { item: this.get(id).name }), 'good');
      else if (status === 'pending') { if (!$('#kit-shop').open) this.note(Kit.t('kit.shopPending')); } // im Fenster „Extras“ steht es schon am Kauf
      else if (status === 'offline') this.note(Kit.t('kit.shopOffline'));
      else if (status === 'failed') this.note(Kit.t('kit.shopFailed'));
      if (owned && id !== 'remove_ads') Kit.countOffer(id, 'done');
      this._sync(); Kit.updateAppUi();
      return { owned, status };
    },
    /** Käufe wiederherstellen, alle auf einmal (neues Handy). { ok, owned: [ids] } */
    async restore() {
      const W = window.Werft;
      if (this._busy || !W?.app) return { ok: false, owned: [] };
      this._busy = true;
      const one = async () => { const r = await W.removeAds.restore(); return { ok: true, owned: r?.owned ? ['remove_ads'] : [] }; };
      const r = await Promise.resolve(W.purchases ? W.purchases.restore() : one()).catch(() => null) || { ok: false, owned: [] };
      this._busy = false;
      const only = r.owned.length === 1 && r.owned[0] === 'remove_ads';
      this.note(r.owned.length ? Kit.t(only ? 'kit.removeAdsDone' : 'kit.restored') : Kit.t(r.ok ? 'kit.restoreNone' : 'kit.shopOffline'), r.owned.length ? 'good' : '');
      this._sync(); Kit.updateAppUi();
      return r;
    },
    /** Vor Werft.ready anmelden, sonst ginge verloren, was beim Start herauskommt (Zahlung kam an, Erstattung) */
    listen(W) { this._news = []; W.on('products', (list) => (this._news ? this._news.push(...list) : this._tell(list))); },
    start() {
      this._adFree = !!window.Werft.removeAds.owned;
      const early = this._news || [];
      this._news = null;
      Kit.emit('shop');
      if (early.length) setTimeout(() => this._tell(early), 0);
    },
    /** Neues aus dem Store ans Spiel. Was der Spieler gerade selbst angestoßen hat (buy, restore), meldet schon der Aufruf */
    _tell(list) {
      for (const c of list) Kit.emit('purchase', { id: c.id, owned: c.owned, pending: c.pending, why: c.why });
      const self = list.filter((c) => c.why === 'store'), names = (l) => ({ item: l.map((c) => this.get(c.id).name).join(', ') });
      const paid = self.filter((c) => c.owned && c.was?.pending), gone = self.filter((c) => !c.owned && c.was?.owned);
      if (paid.length) this.note(Kit.t('kit.shopThanks', names(paid)), 'good');
      else if (gone.length) this.note(Kit.t('kit.shopRefunded', names(gone)));
      else if (self.some((c) => c.owned)) this.note(Kit.t('kit.restored'), 'good');
      this._sync(); Kit.updateAppUi();
    },
    _sync() {
      const now = !!window.Werft?.removeAds.owned;
      if (this._adFree !== null && now !== this._adFree) {
        if (now) Kit.ads.closeOffer(); // „Lieber ohne Werbung?“ hat sich erledigt
        Kit.emit('removeAds', now); // auch nach einem anderen Kauf mit removesAds und nach einer Erstattung (false)
      }
      this._adFree = now;
      Kit.emit('shop');
    },
  },

  // ---------- Belohnungen gegen ein Video, das der Spieler selbst startet (Kit 1.29) ----------
  // Das Spiel bietet an einer Stelle mit Limit etwas an (Weiterspielen, Tipp, doppelte Münzen) und fragt:
  //   const { granted } = await Kit.rewards.offer('continue'); if (granted) …
  // In der App mit Werbung läuft dafür ein AdMob-Video („Anzeige mit Prämie“, über werft.js). Überall sonst gibt es die
  // Belohnung direkt ohne Video: im Browser (immer werbefrei), nach „Werbung entfernen“, ohne Einwilligung und wenn gerade
  // kein Video da ist. Wer das Video abbricht, bekommt nichts. Das Limit hält das Spiel selbst (Kit.rewards kennt keine Runden).
  // Kit.rewards.bind(knopf) hängt in der App „▶ Video“ an den Knopf, damit vorher klar ist, dass Werbung kommt.
  rewards: {
    _els: new Set(),
    _busy: false,
    /** Kommt beim Einlösen gerade ein Video? Sonst gibt offer() die Belohnung direkt. */
    get viaAd() { return !!(Kit.ads.enabled && window.Werft?.ads?.rewardAvailable); },
    /** Belohnung einlösen. { granted, viaAd }: granted false nur, wenn das Video abgebrochen wurde (oder schon eins läuft). */
    async offer(name = 'reward') {
      if (this._busy) return { granted: false, viaAd: false };
      if (Kit.app && window.Werft?.app) await window.Werft.ready;
      if (!this.viaAd) return { granted: true, viaAd: false };
      this._busy = true;
      try {
        const r = await window.Werft.ads.reward(name, {
          beforeAd: () => { Kit.audio?.setHidden(true); Kit.emit('pause', true); },
          afterAd: () => { Kit.audio?.setHidden(document.hidden); Kit.emit('pause', false); },
        });
        if (!r?.available) return { granted: true, viaAd: false }; // kein Video zu haben: trotzdem belohnen
        return { granted: !!r.rewarded, viaAd: true };
      } catch { return { granted: true, viaAd: false }; } finally { this._busy = false; }
    },
    /** Knopf markieren: in der App mit Werbung „▶ Video“ dahinter (CSS ::after), sonst nichts. Gibt den Knopf zurück. */
    bind(el) {
      if (!el) return el;
      el.classList.add('kit-reward');
      this._els.add(el);
      this.refresh();
      return el;
    },
    /**
     * Hilfe, die alle `ms` kostenlos ist und dazwischen ein Video kostet (Vorlage: gesperrte Bucht in Shuttle Jam).
     * Nur für Hilfen, die es vorher schon gratis gab: Die Wartezeit macht sie nicht seltener, sie bietet nur das Video an.
     * Im Browser und nach „Werbung entfernen“ (viaAd aus) ist sie immer kostenlos. Der Zeitpunkt übersteht Neustarts (Kit.store).
     *   const bay = Kit.rewards.cooldown('bay', 3 * 60_000);
     *   bay.bind(knopf);           // „▶ Video“ nur, solange gewartet wird; springt live um
     *   bay.ring(schlossEl);       // DOM: Ring, der sich füllt, und ▶-Plakette (CSS), Hüpfer, wenn wieder gratis
     *   Kit.rewards.drawRing(ctx, x, y, r, bay); // Canvas: dasselbe gezeichnet, je Bild aufrufen
     *   if ((await bay.take()).granted) oeffnen();   // gratis (startet die Wartezeit) oder nach dem Video
     *   bay.wait() → ms bis gratis (0 = gratis) · bay.progress() → 0…1 · bay.onReady(fn) → wieder gratis (für Hüpfer/Ton)
     * Mehrere Gratis-Einsätze je Zeitraum (Kit 1.33), für kleine Hilfen wie einen Tipp, der nur einen Zug zeigt:
     *   const hint = Kit.rewards.cooldown('hint', 3 * 60_000, { charges: 3 }); // 3 gratis in 3 Minuten
     *   Jeder Gratis-Einsatz kommt `ms` nach dem Einlösen zurück (gleitendes Fenster). Erst wenn alle verbraucht sind,
     *   wartet die Hilfe (Ring, „▶ Video“). hint.left() → noch gratis (Infinity ohne Video), hint.charges, hint.onChange(fn).
     *   Ringe zeigen dann die Zahl als Plakette (data-kit-left, kit.css), Kit.rewards.drawRing zeichnet sie auch.
     * `ms` und `charges` sind der Standard: In der App gilt, was in der Werft (Reiter „Werbung“) für diesen Namen eingestellt ist.
     */
    cooldown(name, ms, { charges = 1 } = {}) {
      const R = this, key = `cooldown.${name}`;
      let uses = null; // Zeitpunkte der Gratis-Einsätze im Fenster (früher: eine Zahl)
      const load = () => (uses ??= [].concat(Kit.store.get(key, [])).filter((t) => t > 0));
      const cd = {
        name, _els: new Set(),
        /** Wartezeit in ms: aus der Werft (werft.json admob.cooldowns[name] in Sekunden, im Reiter „Werbung“ einstellbar), sonst aus dem Code */
        get ms() { const s = Number(window.Werft?.config?.admob?.cooldowns?.[name]); return s > 0 ? s * 1000 : ms; },
        /** Gratis-Einsätze je Zeitraum: aus der Werft (werft.json admob.charges[name]), sonst aus dem Code */
        get charges() { const n = Math.floor(Number(window.Werft?.config?.admob?.charges?.[name])); return n >= 1 ? n : Math.max(1, Math.floor(charges) || 1); },
        defaultMs: ms, defaultCharges: charges, _rings: new Set(), _ready: new Set(), _change: new Set(), _was: false, _left: null,
        /** Einsätze, die noch im Fenster liegen (älteste zuerst) */
        _live() { const now = Date.now(), m = this.ms; return load().filter((t) => t + m > now).sort((a, b) => a - b).slice(-this.charges); },
        left() { return R.viaAd ? Math.max(0, this.charges - this._live().length) : Infinity; },
        wait() { if (!R.viaAd) return 0; const l = this._live(); return l.length < this.charges ? 0 : Math.max(0, l[0] + this.ms - Date.now()); },
        progress() { const w = this.wait(); return w ? 1 - w / this.ms : 1; },
        /** Einlösen: { granted, viaAd, free }. Gratis verbraucht einen Einsatz (kommt nach `ms` zurück), ein Video nicht. */
        async take() {
          if (!this.wait()) { if (R.viaAd) { uses = [...this._live(), Date.now()]; Kit.store.set(key, uses); } R._tick(); return { granted: true, viaAd: false, free: true }; }
          return { ...(await R.offer(name)), free: false };
        },
        bind(el) { if (el) { R.bind(el); this._els.add(el); R._tick(); } return el; },
        ring(el) { if (el) { el.classList.add('kit-cd-ring'); this._rings.add(el); R._tick(); } return el; },
        onReady(fn) { this._ready.add(fn); return () => this._ready.delete(fn); },
        /** Anzahl der Gratis-Einsätze hat sich geändert (eingelöst oder zurückgekommen): fn(left) */
        onChange(fn) { this._change.add(fn); return () => this._change.delete(fn); },
        /** Wartezeit als „m:ss“ für Texte („Gratis wieder in {t}“) */
        label() { const s = Math.ceil(this.wait() / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; },
      };
      this._cds.add(cd);
      this._tick();
      return cd;
    },
    _cds: new Set(),
    _timer: 0,
    /** Sekündlich: Knöpfe und Ringe nachführen, „wieder gratis“ melden. Läuft nur, solange irgendwo gewartet wird. */
    _tick() {
      clearTimeout(this._timer);
      let busy = false;
      for (const cd of this._cds) {
        const w = cd.wait(), p = w ? 1 - w / cd.ms : 1, left = cd.left();
        if (cd._was && !w) {
          for (const fn of cd._ready) { try { fn(); } catch (e) { console.warn(e); } }
          for (const el of cd._rings) { el.classList.remove('kit-cd-hop'); void el.offsetWidth; if (!Kit.reducedMotion) el.classList.add('kit-cd-hop'); }
        }
        if (cd._left !== null && cd._left !== left) for (const fn of cd._change) { try { fn(left); } catch (e) { console.warn(e); } }
        cd._was = w > 0; cd._left = left;
        busy ||= cd._was || (left !== Infinity && left < cd.charges); // auch weiterzählen, solange ein Einsatz zurückkommt
        for (const el of cd._els) el.classList.toggle('kit-reward-free', !w);
        for (const el of cd._rings) {
          el.classList.toggle('kit-cd-wait', !!w); el.style.setProperty('--kit-cd', p.toFixed(4));
          if (cd.charges > 1 && left !== Infinity) el.dataset.kitLeft = left; else delete el.dataset.kitLeft;
        }
      }
      if (busy) this._timer = setTimeout(() => this._tick(), 1000);
    },
    /** Canvas: Wartering mit ▶-Plakette um (x, y), solange `cd` wartet; bei charges > 1 sonst die Zahl der Gratis-Einsätze. opts: { color, track, badge, width } */
    drawRing(ctx, x, y, r, cd, { color = '#ffd21f', track = 'rgba(0,0,0,.25)', badge = '#27477a', width = Math.max(3, r * 0.15) } = {}) {
      const w = cd.wait(), left = cd.left?.() ?? Infinity;
      if (!w) {
        // mehrere Gratis-Einsätze: Zahl als Plakette, solange nicht gewartet wird
        if (!(cd.charges > 1) || left === Infinity) return false;
        const bx = x + r * 0.76, by = y + r * 0.76, br = r * 0.36;
        ctx.save();
        ctx.fillStyle = badge; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, br * 0.2);
        ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = `900 ${Math.round(br * 1.25)}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(left), bx, by + br * 0.06);
        ctx.restore();
        return true;
      }
      const p = 1 - w / cd.ms;
      ctx.save();
      ctx.lineCap = 'round'; ctx.lineWidth = width;
      ctx.strokeStyle = track; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + p * Math.PI * 2); ctx.stroke();
      const bx = x + r * 0.76, by = y + r * 0.76, br = r * 0.32;
      ctx.fillStyle = badge; ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, br * 0.2);
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(bx - br * 0.32, by - br * 0.45); ctx.lineTo(bx + br * 0.5, by); ctx.lineTo(bx - br * 0.32, by + br * 0.45); ctx.closePath(); ctx.fill();
      ctx.restore();
      return true;
    },
    /**
     * Wer festhängt, bekommt einen Ausweg angeboten: Level überspringen oder ein Tipp, freiwillig, gegen ein Video (Kit 1.37).
     *   const help = Kit.rewards.stuck('skip-level', { fails: 3, kind: 'skip', slot: '#help', give: () => { unlock(n + 1); startLevel(n + 1); } });
     *   help.start(n)      Level n beginnt (auch beim Neustart desselben Levels; der Stand bleibt dann)
     *   help.fail()        Fehlversuch: verloren oder neu gestartet
     *   help.progress()    Es geht voran: die Wartezeit `seconds` beginnt von vorn
     *   help.stop()        Level gewonnen oder verlassen: Angebot weg
     * Bereit nach `fails` Fehlversuchen ODER nach `seconds` Sekunden ohne progress() (0 = aus, nur sichtbare Spielzeit).
     * Dann erscheint in `slot` eine ruhige Zeile mit Knopf und ×. Eigener Knopf statt Zeile: { button: el }, das Kit blendet
     * ihn ein und aus und markiert ihn mit „▶ Video“. × heißt: in diesem Level erst nach ebenso vielen weiteren Versuchen wieder.
     * Limits: `perLevel` (1) und `perDay` (5). give() läuft nur, wenn das Video zu Ende ist (oder es keins braucht: Browser,
     * nach „Werbung entfernen“, nichts geladen). Texte: { title, action } als fertige Texte oder Schlüssel aus i18n.
     */
    stuck(name, { fails = 3, seconds = 0, kind = 'skip', perLevel = 1, perDay = 5, slot = null, button = null, title = 'kit.stuckTitle', action = kind === 'tip' ? 'kit.stuckTip' : 'kit.stuckSkip', give = null } = {}) {
      const key = `stuck.${name}`, count = (what) => Kit.countOffer(name, what), text = (k) => (k in Kit.strings ? Kit.t(k) : k);
      let s = { level: null, fails: 0, used: 0, day: '', today: 0, ...Kit.store.get(key, {}) };
      let on = false, idle = 0, need = fails, timer = 0, row = null, taking = false, was = false, told = '';
      const save = () => Kit.store.set(key, s);
      const btn = pick1(button);
      const h = {
        name,
        get fails() { return s.fails; },
        /** Hängt der Spieler fest und darf er noch? */
        get ready() {
          if (!on || s.used >= perLevel || (s.day === localDay() && s.today >= perDay)) return false;
          return s.fails >= need || (seconds > 0 && idle >= seconds);
        },
        start(level) {
          if (String(level) !== s.level) { s = { ...s, level: String(level), fails: 0, used: 0 }; need = fails; save(); }
          on = true; idle = 0; update();
          clearInterval(timer);
          // Nur zählen, wenn wirklich gespielt wird: sichtbar, kein Dialog offen
          if (seconds > 0) timer = setInterval(() => { if (!document.hidden && !$('dialog.kit-dialog[open]') && ++idle >= seconds) update(); }, 1000);
        },
        fail() { if (on) { s.fails++; idle = 0; save(); update(); } },
        progress() { idle = 0; },
        stop() { on = false; clearInterval(timer); update(); },
        /** Wegtippen: in diesem Level erst nach ebenso vielen weiteren Fehlversuchen (bzw. Sekunden) wieder */
        dismiss() { need = s.fails + fails; idle = 0; count('close'); update(); },
        async take() {
          if (taking || !h.ready) return { granted: false, viaAd: false };
          taking = true; count('tap');
          const level = s.level;
          let r; try { r = await Kit.rewards.offer(name); } finally { taking = false; }
          if (r.granted && on && s.level === level) {
            const d = localDay();
            s = { ...s, used: s.used + 1, today: s.day === d ? s.today + 1 : 1, day: d }; save();
            count('done'); update();
            give?.(r);
          }
          return r;
        },
      };
      const update = () => {
        const r = h.ready;
        if (btn) btn.hidden = !r;
        if (r === was) return;
        was = r;
        if (!r) { row?.close(true); row = null; return; }
        if (told !== s.level) { told = s.level; count('shown'); } // je Level einmal
        if (!btn) row = offerRow({ slot, icon: kind === 'tip' ? 'tip' : 'skip', title: text(title), action: text(action), reward: true, onAction: () => h.take(), onClose: () => { row = null; h.dismiss(); } });
      };
      if (btn) { btn.hidden = true; Kit.rewards.bind(btn); btn.addEventListener('click', () => h.take()); }
      return h;
    },
    /** Markierungen auffrischen (nach Kauf, Einwilligung, Sprachwechsel; ruft das Kit selbst auf) */
    refresh() {
      const on = this.viaAd;
      // Als ::after aus data-kit-video: übersteht es, wenn das Spiel den Text des Knopfs neu setzt (textContent, data-i18n)
      for (const el of this._els) {
        if (!el.isConnected) { this._els.delete(el); continue; }
        el.dataset.kitVideo = `▶ ${Kit.t('kit.rewardVideo')}`;
        el.classList.toggle('kit-reward-ad', on);
      }
      this._tick?.();
    },
  },

  // ---------- Bewertung im Play Store (In-App Review, nur in der Android-App aus der Werft) ----------
  // Das Spiel meldet nur positive Momente: Kit.review.moment('level-won'). Zählt keine Siege (dafür Kit.stats.win()). Nie nach einem Scheitern, nie mit Vorfrage
  // („Gefällt dir das Spiel?“) und nie gegen Belohnung, das verbietet Google. Das Kit entscheidet, ob es fragt:
  // erst ab der Schwelle des Spiels (Kit.init({ review: { wins, days } }): so viele positive Momente oder ab diesem
  // Spieltag), dann einmal, und danach frühestens nach cooldownDays wieder. Ob Google den Dialog wirklich zeigt
  // (eigenes Kontingent) und ob jemand bewertet, erfährt die App nicht. Im Browser passiert nichts.
  review: {
    /** Schwelle und Abstand dieses Spiels; null, wenn das Spiel nie fragen will (review: false) */
    get options() {
      const r = Kit.config?.review;
      return r === false ? null : { wins: 12, days: 2, cooldownDays: 30, ...(r || {}) }; // bis Kit 1.33: wins 3, das kam zu früh
    },
    /** Gibt es hier einen Bewertungsdialog? Nur in der Android-App mit Werft 7 und einem Build mit Plugin. */
    get available() { return !!(this.options && Kit.has('review') && window.Werft?.app && window.Werft.review?.available); },
    /** Wurde gerade erst nach einer Bewertung gefragt? Dann keine Werbung und kein Angebot obendrauf (Kit 1.37) */
    near() { return Date.now() - (this._askedAt || 0) < 60_000; },
    /** Gemerkter Stand (je Installation, „Fortschritt löschen“ lässt ihn stehen) */
    get state() { return { days: 0, lastDay: '', moments: 0, asked: 0, ...Kit.store.get('review', {}) }; },
    /** Spieltage zählen: beim Start und bei jedem Moment (falls über Mitternacht gespielt wird) */
    countDay() {
      const s = this.state;
      if (!Kit.app || !this.options) return s;
      const today = new Date().toLocaleDateString('sv'); // JJJJ-MM-TT in Ortszeit
      if (s.lastDay !== today) { s.days++; s.lastDay = today; Kit.store.set('review', s); }
      return s;
    },
    /**
     * Positiver Moment (Level geschafft, neuer Rekord). Fragt nach, wenn die Schwelle erreicht ist.
     * Gibt { requested } zurück, sobald es weitergehen kann; im Browser und unterhalb der Schwelle sofort.
     */
    async moment(name = 'moment') {
      // Siege zählt seit Kit 1.27 nur Kit.stats.win(): moment() kommt oft verzögert oder nur bei offenem Dialog
      if (!this.options || !Kit.app || !window.Werft?.app) return { requested: false };
      await window.Werft.ready;
      if (!this.available || document.hidden) return { requested: false };
      const o = this.options, s = this.countDay();
      s.moments++;
      const now = Date.now();
      // Direkt nach einer Anzeige oder neben einem Angebot fragt niemand nach einer Bewertung: beim nächsten Moment (Kit 1.37)
      const calm = now - (Kit.ads._lastAt || 0) > 30_000 && !Kit.ads._offer?.open;
      const due = calm && (s.asked
        ? now - s.asked >= o.cooldownDays * 864e5
        : (o.wins > 0 && s.moments >= o.wins) || (o.days > 0 && s.days >= o.days));
      if (due) s.asked = this._askedAt = now; // vorher merken: nie zweimal hintereinander, auch wenn etwas schiefgeht
      Kit.store.set('review', s);
      if (!due) return { requested: false };
      const r = await window.Werft.review.request(name).catch(() => ({ ok: false }));
      return { requested: !!r?.ok };
    },
    /** Zum Testen (Web-Debugging im Testbuild): Stand vergessen, als wäre die App frisch installiert */
    reset() { Kit.store.set('review', {}); },
  },

  /** Knöpfe für Kauf, Wiederherstellen und Einwilligung in den Einstellungen; Datenschutztext passend zur App */
  updateAppUi() {
    const W = window.Werft;
    const inApp = !!(this.app && W?.app);
    const buy = $('.kit-remove-ads');
    const canBuy = inApp && this.has('removeAds') && W.removeAds.available && !W.removeAds.owned;
    if (buy) { buy.hidden = !canBuy; buy.textContent = this.t('kit.removeAds').replace('{price}', W?.removeAds.price || ''); }
    const shopBtn = $('.kit-shop-btn'), sells = inApp && this.shop.items.length > 0 && this.shop.list().some((x) => x.available || x.owned);
    if (shopBtn) shopBtn.hidden = !sells;
    const restore = $('#kit-settings [data-kit="restore"]'), consent = $('[data-kit="ad-consent"]'), links = $('.kit-app-links');
    if (restore) restore.hidden = !(inApp && (W.removeAds.available && !W.removeAds.owned || this.shop.list().some((x) => x.available && !x.owned)));
    if (consent) consent.hidden = !(inApp && W.privacy.available);
    if (links) links.hidden = !(restore && !restore.hidden) && !(consent && !consent.hidden);
    this.rewards.refresh();
    this.shop.render();
    // Welche Version läuft in der App (Live-Updates)? Antippen zeigt das Werft-Protokoll (Werbepausen, Updates)
    const info = $('.kit-app-info');
    if (info) {
      info.hidden = !inApp;
      if (inApp) info.textContent = `Version ${W.config?.web || '?'}`;
    }
    this.renderLegal();
  },
  async buyRemoveAds() { return this.shop.buy('remove_ads'); },
  async restorePurchases() { return this.shop.restore(); },

  // ---------- Ereignisse zählen (GoatCounter) ----------
  /** Angebot im Spiel (Kit 1.37): offer/<spiel>/<web|app|ios>/<name>/<shown|tap|done|close>, name z.B. remove-ads oder skip-level */
  countOffer(name, what) {
    if (this.stats.on) this.countEvent(this.stats.path('offer', `${name}/${what}`), this.countTitle(`Angebot ${name}: ${OFFER_WHAT[what]}`));
  },
  /** Titel für GoatCounter: „Spiel · Kanal“ bzw. „Spiel · Kanal · was“, damit Browser, App und Ereignisse in der Liste klar getrennt sind */
  countTitle(what) {
    const name = this.config?.name || this.config?.id || document.title || 'Spiel';
    return [name, CHANNELS[this.countChannel].countLabel, what].filter(Boolean).join(' · ');
  },
  /** Als App zählt nur die echte App aus der Werft. ?app=play im Browser (Datenschutz-URL, die Google abruft) zählt als Web. */
  get countChannel() { return window.Werft?.app && CHANNELS[this.channel] ? this.channel : 'web'; },
  /** Ereignis zählen. Ist der Zähler noch nicht geladen, wartet es in der Schlange; done() läuft, sobald es abgeschickt ist. */
  countEvent(path, title, done) {
    if (!this.config?.goatcounter || this.testDevice) return;
    (this._counts ||= []).push({ path, title, done });
    this.flushCounts();
  },
  flushCounts() {
    const gc = window.goatcounter;
    if (typeof gc?.count !== 'function' || !this._counts?.length) return;
    for (const c of this._counts.splice(0)) {
      try { gc.count({ path: c.path, title: c.title || c.path, event: true }); c.done?.(); } catch {}
    }
  },

  // ---------- Wiederkehr und Fortschritt (Kit 1.18, erweitert in 1.22) ----------
  // Kommen neue Spieler wieder, wie weit kommen sie, wie oft und wie lange spielen sie? Gezählt wird ohne Kennung,
  // nur als Ereignis bei GoatCounter, und nur an Schwellen:
  //   ret/<spiel>/<web|app|ios>/d<N>   Das Spiel wurde N Tage nach dem ersten Start geöffnet (N = 0, 1, 3, 7, 14, 30, 60, 90),
  //                                    je Gerät höchstens einmal am Tag. Wiederkehr Tag 1 = d1 von heute / d0 von gestern.
  //   win/<spiel>/<web|app|ios>/<N>    Das N-te Level wurde gewonnen (N = 1, 3, 5, 10, 20, 30, 50, 100, 200), je Gerät einmal.
  //                                    Ein Sieg ist jeder Aufruf von Kit.stats.win(), vom Spiel sofort beim Sieg (Kit 1.27;
  //                                    vorher zählte Kit.review.moment(), das Spiele oft erst Sekunden später oder gar nicht aufriefen).
  //   days/<spiel>/<web|app|ios>/<N>   Das Gerät hat an N verschiedenen Kalendertagen gespielt (N = 2, 3, 5, 7, 10, 15, 20, 30, 50, 100), je Gerät einmal.
  //   level/<spiel>/<web|app|ios>/<N>  Level N wurde begonnen (Kit.stats.level(n), vom Spiel aufgerufen), je Gerät und Level einmal.
  //   round/<spiel>/<web|app|ios>/<N>  Die N-te Runde ist zu Ende gespielt (Kit.stats.round(), Kit 1.28), N = 1, 3, 5 … 200, 500, je Gerät einmal.
  //                                    Für Spiele ohne Level (Flüge, Läufe, Partien), gewonnen oder nicht.
  //   time/<spiel>/<web|app|ios>/<M>   M Minuten sichtbar gespielt in einer Sitzung (M = 1, 3, 5, 10, 20, 30, 60), je Sitzung einmal.
  //                                    Eine Sitzung endet nach 30 Minuten unsichtbar oder beim Schließen.
  //   ver/<spiel>/<web|app|ios>/<V>    Version V läuft (Kit.init({ version }), in der App sonst die Version aus der Werft), je Gerät und Version einmal.
  // Der Tag des ersten Starts, die Spieltage, die Siege und die schon gezählten Level liegen nur auf dem Gerät (<id>:stats),
  // die Sitzung nur im Tab (sessionStorage). Geräte, die das Spiel schon vor Kit 1.18 hatten, zählen bei ret, win, days und
  // level nicht mit: Ihr erster Tag bzw. ihr Stand ist unbekannt, sie würden die neuen Spieler verfälschen. Spielzeit und
  // Version zählen für alle. Testgeräte von Google (Pre-Launch-Bericht) zählen gar nicht (Kit.testDevice).
  stats: {
    DAYS: [0, 1, 3, 7, 14, 30, 60, 90],
    WINS: [1, 3, 5, 10, 20, 30, 50, 100, 200],
    ROUNDS: [1, 3, 5, 10, 20, 30, 50, 100, 200, 500],
    PLAYDAYS: [2, 3, 5, 7, 10, 15, 20, 30, 50, 100],
    MINUTES: [1, 3, 5, 10, 20, 30, 60],
    /** Nach so langer Zeit unsichtbar beginnt eine neue Sitzung */
    SESSION_GAP: 30 * 60e3,
    get on() { return Kit.config?.stats !== false && !!Kit.config?.goatcounter && !navigator.webdriver && !Kit.testDevice; },
    get state() { return Kit.store.get('stats', null); },
    path(kind, what) {
      const id = Kit.config.id || 'game';
      return `${kind}/${id}/${CHANNELS[Kit.countChannel].countAs || 'web'}/${what}`;
    },
    /** Beim Start: merken, wann dieses Gerät zum ersten Mal gespielt hat, den heutigen Tag zählen, Sitzung und Version */
    start(fresh) {
      if (!this.on) return;
      if (!this.state) Kit.store.set('stats', fresh ? { first: localDay(), wins: 0, rounds: 0, days: 0 } : { first: null });
      this.day();
      this.session.start();
      this.version();
    },
    day() {
      let st = this.state;
      if (!this.on || !st?.first) return;
      const today = localDay(), n = dayDiff(st.first, today);
      // Spieltage: Geräte aus Kit 1.18–1.21 haben noch keinen Zähler. Nur wer heute zum ersten Mal spielt, fängt sauber bei 0 an.
      const before = st;
      if (st.days === undefined) st = { ...st, days: st.first === today ? 0 : null };
      if (st.days !== null && st.lastDay !== today) st = { ...st, days: st.days + 1, lastDay: today };
      if (st !== before) Kit.store.set('stats', st);
      if (st.days) for (const d of this.PLAYDAYS) {
        // Alle erreichten Schwellen, die noch nicht abgeschickt sind (offline: beim nächsten Start nachgeholt)
        if (d > st.days || d <= (st.daysSent || 0)) continue;
        Kit.countEvent(this.path('days', d), Kit.countTitle(`an ${d} Tagen gespielt`),
          () => { const s = this.state; if ((s.daysSent || 0) < d) Kit.store.set('stats', { ...s, daysSent: d }); });
      }
      // Erster Tag ganz ohne Netz: „neuer Spieler“ kam nie an. Einmal nachmelden (late/…/<tage>), sonst fehlt das Gerät spurlos
      if (!st.sent && !st.late && n > 0) {
        Kit.countEvent(this.path('late', n > 14 ? '15+' : n), Kit.countTitle(`erster Start nachgemeldet (vor ${n > 14 ? 'über 14' : n} ${n === 1 ? 'Tag' : 'Tagen'}, damals offline)`),
          () => Kit.store.set('stats', { ...this.state, late: true }));
      }
      if (st.sent === today || !this.DAYS.includes(n)) return;
      Kit.countEvent(this.path('ret', `d${n}`), Kit.countTitle(n === 0 ? 'neuer Spieler' : `wieder da nach ${n} ${n === 1 ? 'Tag' : 'Tagen'}`),
        () => Kit.store.set('stats', { ...this.state, sent: today })); // erst merken, wenn es wirklich abgeschickt ist (offline: später am selben Tag)
    },
    /**
     * Ein Level ist gewonnen: das Spiel ruft das sofort beim Sieg auf, vor Animationen und Dialog, nie bei Rekorden ohne Sieg.
     * An den Schwellen geht ein Ereignis raus. Getrennt von Kit.review.moment(), das nur die Bewertung betrifft.
     */
    win() {
      const st = this.state;
      if (!this.on || !st?.first) return;
      const wins = (st.wins || 0) + 1;
      Kit.store.set('stats', { ...st, wins });
      if (this.WINS.includes(wins)) Kit.countEvent(this.path('win', wins), Kit.countTitle(`${wins} Level geschafft`));
      this.day(); // falls über Mitternacht gespielt wird
    },
    /**
     * Eine Runde ist zu Ende gespielt (Flug, Lauf, Partie), egal wie sie ausging: das Spiel ruft das einmal je Runde auf,
     * wenn das Ergebnis feststeht. Für Spiele ohne Level, bei denen win() wenig sagt. An den Schwellen geht ein Ereignis raus,
     * der Titel trägt den Namen der Runden aus Kit.init({ rounds }) (die Werft zeigt ihn statt „Level“).
     * Geräte, die das Spiel schon vor Kit 1.28 hatten, zählen ab ihrer ersten Runde mit Kit 1.28.
     */
    round() {
      const st = this.state;
      if (!this.on || !st?.first) return;
      const rounds = (st.rounds || 0) + 1;
      Kit.store.set('stats', { ...st, rounds });
      const name = String(Kit.config.rounds || 'Runden').replace(/[·/]/g, ' ').trim().slice(0, 24) || 'Runden';
      if (this.ROUNDS.includes(rounds)) Kit.countEvent(this.path('round', rounds), Kit.countTitle(`${rounds} ${name}`));
      this.day();
    },
    /**
     * Level n wird begonnen (nummerierte Level, 1 = erstes). Je Gerät und Level geht einmal ein Ereignis raus,
     * die Werft sieht daran, bei welchem Level Spieler aufhören. Wiederholen und Zurückspringen zählen nicht noch einmal.
     */
    level(n) {
      n = Number(n);
      const st = this.state;
      if (!this.on || !st?.first || !Number.isInteger(n) || n < 1 || n > 9999) return;
      if ((st.levels || []).includes(n) || this._levelsPending?.has(n)) return;
      (this._levelsPending ||= new Set()).add(n);
      Kit.countEvent(this.path('level', n), Kit.countTitle(`Level ${n} begonnen`), () => {
        this._levelsPending.delete(n);
        const s = this.state;
        if (!(s.levels || []).includes(n)) Kit.store.set('stats', { ...s, levels: [...(s.levels || []), n].sort((a, b) => a - b) });
      });
      this.day();
    },
    /** Welche Version läuft: einmal je Gerät und Version */
    async version() {
      let v = Kit.config.version;
      if (!v && window.Werft?.app) { await window.Werft.ready?.catch?.(() => {}); v = window.Werft.config?.web; }
      v = String(v || '').replace(/[^\w.-]/g, '').slice(0, 32);
      const st = this.state;
      if (!v || !st || st.ver === v) return;
      Kit.countEvent(this.path('ver', v), Kit.countTitle(`Version ${v}`), () => Kit.store.set('stats', { ...this.state, ver: v }));
    },
    // Spielzeit je Sitzung: nur sichtbare Zeit. Ein Zeitgeber wartet bis zur nächsten Schwelle (kein Ticken),
    // unsichtbar läuft keiner. Der Stand liegt im sessionStorage, damit ein neu geladener Tab (Android verwirft
    // Tabs im Hintergrund) dieselbe Sitzung fortsetzt.
    session: {
      key() { return `${Kit.config.id || 'game'}:session`; },
      load() { try { return JSON.parse(sessionStorage.getItem(this.key())) || null; } catch { return null; } },
      save() { try { sessionStorage.setItem(this.key(), JSON.stringify(this.s)); } catch {} },
      start() {
        const now = Date.now();
        this.s = this.load() || { ms: 0, sent: 0, hiddenAt: now };
        this.resume(now);
        const away = () => this.pause(Date.now());
        document.addEventListener('visibilitychange', () => (document.hidden ? away() : this.resume(Date.now())));
        addEventListener('pagehide', away);
      },
      /** Sichtbar geworden: nach langer Pause neue Sitzung, dann bis zur nächsten Schwelle warten */
      resume(now) {
        if (document.hidden || this.since) return;
        if (this.s.hiddenAt && now - this.s.hiddenAt >= Kit.stats.SESSION_GAP) this.s = { ms: 0, sent: 0 };
        this.s.hiddenAt = null;
        this.since = now;
        this.save();
        this.schedule();
      },
      pause(now) {
        clearTimeout(this.timer);
        if (this.since) this.s.ms += now - this.since;
        this.since = null;
        this.s.hiddenAt = now;
        this.save();
      },
      played() { return this.s.ms + (this.since ? Date.now() - this.since : 0); },
      schedule() {
        clearTimeout(this.timer);
        const next = Kit.stats.MINUTES.find((m) => m > this.s.sent);
        if (!next || !this.since) return;
        this.timer = setTimeout(() => this.check(), Math.max(0, next * 60e3 - this.played()) + 50);
      },
      check() {
        const played = this.played();
        for (const m of Kit.stats.MINUTES) {
          if (m <= this.s.sent || played < m * 60e3) continue;
          this.s.sent = m;
          Kit.countEvent(Kit.stats.path('time', m), Kit.countTitle(`${m} Min. gespielt`));
        }
        this.save();
        this.schedule();
      },
    },
  },

  /**
   * Testgerät von Google (Firebase Test Lab, Pre-Launch-Bericht der Play Console)? Dort zählt das Kit gar nichts,
   * weder Aufrufe noch Ereignisse. Erkennen kann das nur die native App: Die Werft setzt Werft.testLab = true,
   * wenn die Systemeinstellung firebase.test.lab "true" ist (Werft 9).
   */
  get testDevice() { return !!(window.Werft?.app && window.Werft.testLab === true); },

  loadCounter() {
    const gc = this.config.goatcounter;
    if (!gc || this.testDevice) return; // Googles Testgeräte verfälschen sonst die App-Zahlen
    const id = this.config.id || 'game';
    if (window.Werft?.app || !/^(localhost|127\.|\[::1\])/.test(location.hostname)) { // in der App heißt der Host auch localhost
      // Gemeinsamer Zähler für alle Spiele: Aufrufe landen unter /<spiel-id>/…
      const sub = CHANNELS[this.countChannel].countAs; const base = sub ? `/${id}/${sub}` : `/${id}`; // Aufrufe aus der Play-Store-App getrennt sehen
      // allow_local: In der App heißt der Host localhost, count.js verwirft solche Aufrufe sonst stillschweigend
      // allow_frame: Im Handy-Rahmen (breite Bildschirme) läuft das Spiel in einem iframe, count.js verwirft Aufrufe aus Frames sonst stillschweigend
      window.goatcounter = { ...(window.goatcounter || {}), allow_local: !!window.Werft?.app, allow_frame: !!this.framed, path: (p) => `${base}${p.startsWith('/') ? p : `/${p}`}`, title: () => this.countTitle() };
      const load = () => {
        const s = document.createElement('script');
        s.async = true; s.src = 'https://gc.zgo.at/count.js'; s.dataset.goatcounter = gc;
        s.addEventListener('load', () => this.flushCounts());
        // Beim Start offline: sobald wieder Netz da ist, noch einmal. Bis Kit 1.36 fehlte so der ganze Start, samt „neuer Spieler“
        s.addEventListener('error', () => { s.remove(); addEventListener('online', load, { once: true }); });
        document.head.append(s);
      };
      load();
    }
    // Klicks auf „Kaffee spendieren“ als Ereignis zählen: kofi/<spiel-id>/<footer|settings>
    document.addEventListener('click', (e) => {
      const a = e.target.closest?.('a[href*="ko-fi.com"]');
      if (!a) return;
      const where = a.dataset.kofi || 'link';
      try {
        window.goatcounter?.count?.({ path: `kofi/${id}/${where}`, title: this.countTitle(`Klick auf Ko-fi (${where})`), event: true });
      } catch {}
    }, true);
  },
};

// ---------- Angebote im Spiel (Kit 1.37): eine ruhige Zeile mit Symbol, Text, Knopf und × ----------
const OFFER_GAPS = [0, 1, 3, 7, 14]; // Tage bis zum nächsten Angebot „Ohne Werbung“, je öfter es schon kam
const OFFER_WHAT = { shown: 'gezeigt', tap: 'angetippt', done: 'eingelöst', close: 'weggetippt' };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const pick1 = (x) => (typeof x === 'string' ? $(x) : x || null);
/** Wirklich zu sehen: im Dokument, mit Fläche, nicht ausgeblendet (auch nicht über einen Vorfahren) */
const visible = (el) => el.isConnected && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden' && (el.checkVisibility?.({ opacityProperty: false, visibilityProperty: true }) ?? true);
const OFFER_ICONS = {
  skip: '<path d="M5 6l7 6-7 6zM13 6l7 6-7 6z" fill="currentColor"/>',
  tip: '<path d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 0 0-3.6 10.8c.5.4.8 1 .8 1.7h5.6c0-.7.3-1.3.8-1.7A6 6 0 0 0 12 3.5z"/>',
};
function offerRow({ slot, icon = '', title, sub = '', action, label = '', reward = false, onAction, onClose }) {
  // Ohne slot: in den offenen Dialog, sonst schwebend (hinter einem modalen Dialog wäre die Zeile weder zu sehen noch zu tippen)
  const host = pick1(slot) || $('dialog.kit-dialog[open] .kit-card') || null, el = document.createElement('aside');
  el.className = `kit-offer${host ? '' : ' kit-offer-float'}`;
  el.innerHTML = `${!icon ? '' : `<svg class="kit-offer-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${OFFER_ICONS[icon]}</svg>`}
    <span class="kit-offer-text"><b></b><small></small></span>
    <button type="button" class="kit-offer-go"></button>
    <button type="button" class="kit-offer-close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>`;
  const go = $('.kit-offer-go', el), x = $('.kit-offer-close', el), small = $('small', el);
  $('b', el).textContent = title; go.textContent = action;
  if (sub) small.textContent = sub; else small.remove();
  if (label) go.setAttribute('aria-label', label);
  el.setAttribute('aria-label', title);
  x.setAttribute('aria-label', Kit.t('kit.close'));
  // Kit.on('offer', open): Das Spiel kann sein Brett anpassen, wenn die Zeile Platz braucht oder wieder freigibt
  const row = { el, open: true, close() { if (!row.open) return; row.open = false; el.remove(); host?.classList.remove('kit-has-offer'); Kit.emit('offer', false); } };
  // Das Spiel hört oft am document auf Tipps (Brett, „irgendwo tippen“): Tipps auf die Zeile bleiben hier
  for (const ev of ['pointerdown', 'pointerup', 'touchstart', 'mousedown', 'click']) el.addEventListener(ev, (e) => e.stopPropagation());
  go.addEventListener('click', async () => { if (go.disabled) return; go.disabled = true; Kit.audio?.sfx.click?.(); try { await onAction(row); } finally { go.disabled = false; } });
  x.addEventListener('click', () => { Kit.audio?.sfx.click?.(); row.close(); onClose?.(); });
  (host || document.body).append(el);
  host?.classList.add('kit-has-offer');
  if (reward) Kit.rewards.bind(go); // „▶ Video“ in der App; erst jetzt, bind() vergisst Knöpfe, die nicht im Dokument stehen
  Kit.emit('offer', true);
  return row;
}

function toggleHtml(key, labelKey, hintKey) {
  return `<label class="kit-row kit-toggle"><span><span data-i18n="${labelKey}"></span>${hintKey ? `<small data-i18n="${hintKey}"></small>` : ''}</span><input type="checkbox" role="switch" data-kit-setting="${key}" id="kit-set-${key}"><i aria-hidden="true"></i></label>`;
}
function gearSvg() {
  return '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
}

// Animationen aus Streifen (siehe sprite.js); braucht kein init, liest reducedMotion live
Kit.sprite = createSprites(() => Kit);

export { Kit };
export default Kit;
