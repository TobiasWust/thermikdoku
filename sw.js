// Offline-Cache: Logik steckt im Kit (Netzwerk zuerst, Cache als Rückfall)
self.GAME_CACHE = 'thermikdoku';
self.PRECACHE = [
  'css/style.css', 'js/game.js', 'js/puzzle.js', 'js/audio.js', 'js/worker.js', 'js/i18n.js', 'js/tutorial.js', 'js/appstore.js', 'js/crew.js', 'js/rang.js', 'js/schmuck.js', 'js/post.js', 'js/teilen.js', 'js/karte.js', 'js/qr.js', 'kit/sprite.js',
  'i18n/de.json', 'i18n/en.json',
  'icons/icon-64.png', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'assets/glider-1.webp', 'assets/glider-2.webp', 'assets/glider-3.webp', 'assets/glider-4.webp',
  'assets/glider-5.webp', 'assets/glider-6.webp', 'assets/glider-happy.webp', 'assets/paket-zu.webp', 'assets/paket-offen.webp', 'assets/glider-scared.webp',
  'assets/cloud.webp',
  'assets/crew/mochi.webp', 'assets/crew/pip.webp', 'assets/crew/fenn.webp', 'assets/crew/kiko.webp',
  'assets/crew/bruno.webp', 'assets/crew/dotti.webp', 'assets/crew/koa.webp', 'assets/crew/olli.webp', 'assets/crew/suki.webp',
  'assets/music/baked/musik.json', 'assets/music/baked/menu.m4a', 'assets/music/baked/play.m4a',
];
importScripts('kit/sw-core.js');
