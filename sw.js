/* Raise VERSION with every release: that is what triggers the update bar. */
const VERSION = '0.6.4';
const CACHE = 'vessenmoor-' + VERSION;
const SPRITES = ['abbess', 'ashen', 'bell', 'cantor', 'crypt', 'crypt2', 'crypt3', 'cutter', 'drowned', 'gnawer', 'herb', 'houses', 'keep', 'kilnfather', 'risen', 'smith', 'stoker', 'village', 'warden', 'wizard', 'woods', 'wretch'];   // each has a picture, a normal map and a list of frames
const FLATS = ['flame', 'floor_crypt', 'floor_crypt_n', 'floor_crypt2', 'floor_crypt2_n', 'floor_crypt3', 'floor_crypt3_n', 'g_cobble', 'g_cobble_n', 'g_grass', 'g_grass_n', 'g_mud', 'g_mud_n', 'wall_crypt', 'wall_crypt_n', 'wall_crypt2', 'wall_crypt2_n', 'wall_crypt3', 'wall_crypt3_n'];
const PANELS = ['bonfire', 'camp', 'hud', 'idle', 'items', 'left', 'right', 'rise', 'sit', 'title'];
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'js/core.js', 'js/gl.js', 'js/assets.js', 'js/world.js', 'js/fx.js', 'js/dungeon.js', 'js/deep.js', 'js/rules.js', 'js/loot.js', 'js/shop.js', 'js/spells.js', 'js/foes.js', 'js/dread.js', 'js/combat.js', 'js/foes2.js', 'js/sound.js', 'js/music.js', 'js/sound2.js', 'js/ui.js', 'js/ui2.js', 'js/ui3.js', 'js/ui4.js', 'js/labels.js', 'js/village.js', 'js/cine.js', 'js/demo.js', 'js/game.js', 'js/pwa.js',
  ...SPRITES.flatMap(n => ['.webp', '_n.webp', '.json'].map(x => 'assets/spr/' + n + x)),
  ...FLATS.map(n => 'assets/spr/' + n + '.webp'),
  ...PANELS.map(n => 'assets/ui/' + n + '.webp')];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('vessenmoor-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (e.data === 'SKIP_WAITING') self.skipWaiting();
  if (e.data === 'GET_VERSION' && e.ports[0]) e.ports[0].postMessage(VERSION);
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(hit => hit || fetch(e.request)));
});
