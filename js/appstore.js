// Hinweis auf die iOS-App im App Store (nur Safari & Co. auf iPhone/iPad, nicht in der App, nicht als Home-Bildschirm-Web-App).
// Erscheint erst, wenn der Spieler mindestens ein Rätsel gelöst hat, und dann höchstens einmal pro Gerät.
// Das Kit-Banner beim Start ist auf iOS dafür abgeschaltet (play.banner in Kit.init); Footer- und
// Einstellungs-Link auf den App Store kommen weiter vom Kit.
import Kit from '../kit/kit.js';

export const APPLE_ID = '6841924921';
// Provider-Token „pt“ aus App Store Connect (Kampagnen-Link). Leer = ohne pt; Tobias trägt ihn ein.
const APPSTORE_PT = '';
const URL_ = `https://apps.apple.com/app/id${APPLE_ID}?ct=web-hinweis&mt=8${APPSTORE_PT ? `&pt=${APPSTORE_PT}` : ''}`;
const KEY = 'appstoreHint'; // { shown: true } sobald einmal gezeigt

const LOGO = '<svg class="kit-play-logo" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.4 2-3.6 2.1-3.7-1.2-1.7-3-1.9-3.6-1.9-1.5-.2-3 .9-3.7.9-.8 0-2-.9-3.2-.8-1.7 0-3.2 1-4 2.4-1.7 3-.4 7.4 1.2 9.8.8 1.2 1.8 2.5 3 2.4 1.2 0 1.7-.8 3.1-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.4.9-1.4 1.3-2.7 1.3-2.8 0 0-2.4-.9-2.5-3.9ZM14 5.4c.7-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.5-.6.7-1.2 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.4Z"/></svg>';

/** iPhone, iPad oder iPod (iPadOS meldet sich als Mac mit Touch) */
export const isIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const standalone = () => matchMedia('(display-mode: standalone), (display-mode: fullscreen), (display-mode: minimal-ui)').matches
  || navigator.standalone === true;

// Zum Testen auf jedem Gerät: ?appstore-hint=1 (zeigt ihn bei jedem Laden, sobald die Bedingung „gelöst“ erfüllt ist)
const forced = () => new URLSearchParams(location.search).get('appstore-hint') === '1';

let el = null;
let wanted = false; // Startbildschirm offen, Hinweis soll (nach dem Startlogo) erscheinen

/** Darf der Hinweis jetzt erscheinen? solved = Anzahl gelöster Rätsel */
function allowed(solved) {
  if (solved < 1) return false;
  if (forced()) return true;
  if (!isIOS() || standalone() || Kit.app || window.Werft?.app) return false;
  return !Kit.store.get(KEY, {}).shown;
}

/** Auf dem Startbildschirm aufrufen; zeigt den Hinweis, wenn alles passt */
export async function maybeShowAppStoreHint(solved) {
  if (el || wanted || !allowed(solved)) return;
  wanted = true;
  await Kit.splashDone; // nicht unter dem Startlogo erscheinen
  if (!wanted || el) return; // inzwischen ins Spiel gewechselt
  wanted = false;
  el = document.createElement('aside');
  el.className = 'kit-play-hint appstore-hint';
  el.innerHTML = `${LOGO}
    <div class="appstore-hint-body">
      <p data-i18n="appstore.text"></p>
      <a class="kit-btn kit-btn-primary" target="_blank" rel="noopener noreferrer" href="${URL_}" data-i18n="appstore.button"></a>
    </div>
    <button type="button" class="kit-play-hint-close" data-i18n-aria="kit.close">×</button>`;
  document.body.append(el);
  Kit.translate(el);
  el.querySelector('a').addEventListener('click', () => {
    Kit.countEvent('klicksAufAppStoreImBrowserspiel', Kit.countTitle('Klick auf App Store (Hinweis nach Rätsel)'));
    hideAppStoreHint();
  });
  el.querySelector('button').addEventListener('click', () => { Kit.audio.sfx.click?.(); hideAppStoreHint(); });
  requestAnimationFrame(() => requestAnimationFrame(() => el?.classList.add('show')));
  // Einmal pro Gerät: gilt als gezeigt, sobald er erscheint (Wegklicken ist damit dauerhaft)
  setTimeout(() => Kit.store.set(KEY, { shown: true }), 0);
  Kit.countEvent('appstoreHinweisGezeigt', Kit.countTitle('App-Store-Hinweis gezeigt'));
}

/** Hinweis ausblenden (Schließen, Klick oder Bildschirmwechsel) */
export function hideAppStoreHint() {
  wanted = false;
  const e = el;
  if (!e) return;
  el = null;
  e.classList.remove('show');
  setTimeout(() => e.remove(), 400);
}
