// Kauf „night_crew“ (Nachtflieger, sechs Piloten), einmalig, Vorschlag 2,99 €. Gleiche Form wie Werft.removeAds:
//   { available, owned, price, buy(), restore() }, buy() und restore() liefern { owned }.
// Gleicher Steckplatz wie in Curlicats (js/shop.js dort): Sobald Kit oder Werft weitere Produkte anbieten, melden sie
// sich unter dieser Kennung. Bis dahin ist available false, und das Spiel zeigt weder Preis noch Paket.
export const PRODUCT = 'night_crew';

// Probekauf ohne Geld, nur auf dem eigenen Rechner: ?kauf=test (nie auf der veröffentlichten Seite oder in der App)
const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|[\w.-]+\.(localhost|test))$/.test(location.hostname) && !window.Werft?.app;
const fake = LOCAL && new URLSearchParams(location.search).get('kauf') === 'test' && {
  available: true, owned: false,
  get price() { try { return new Intl.NumberFormat(document.documentElement.lang || 'en', { style: 'currency', currency: 'EUR' }).format(2.99); } catch { return '2.99 €'; } },
  async buy() { await new Promise((r) => setTimeout(r, 400)); this.owned = true; return { owned: true }; },
  async restore() { return { owned: this.owned }; },
};
const real = () => fake || window.Kit?.purchases?.[PRODUCT] || window.Werft?.products?.[PRODUCT] || null;

export const shop = {
  get available() { return !!real()?.available; },
  /** true/false laut Store, null = der Store sagt gerade nichts (offline, Browser): Dann gilt der Spielstand */
  get owned() { const p = real(); return p?.available && !fake ? !!p.owned : null; },
  get price() { return real()?.price || ''; },
  async buy() { return !!(await real()?.buy?.().catch(() => null))?.owned; },
  async restore() { return !!(await real()?.restore?.().catch(() => null))?.owned; },
};
