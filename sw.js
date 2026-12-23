// ინტერნეტით: ყოველთვის ახალი ვერსია. ინტერნეტის გარეშე: ბოლოს შენახული.
var CACHE = 'level-v15';
var FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/base.css',
  'css/calendar.css',
  'css/components.css',
  'css/quests.css',
  'js/main.js',
  'js/game/boss.js',
  'js/game/config.js',
  'js/game/daily.js',
  'js/game/dates.js',
  'js/game/day.js',
  'js/game/exercises.js',
  'js/game/index.js',
  'js/game/quests.js',
  'js/game/state.js',
  'js/game/titles.js',
  'js/ui/actions.js',
  'js/ui/dom.js',
  'js/ui/format.js',
  'js/ui/pwa.js',
  'js/ui/render.js',
  'js/ui/store.js',
  'js/ui/view-exercises.js',
  'js/ui/view-history.js',
  'js/ui/view-quests.js',
  'js/ui/view-setup.js',
  'js/ui/view-titles.js',
  'js/ui/view-today.js',
  'js/ui/widgets.js',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(FILES.map(function (f) { return new Request(f, { cache: 'reload' }); }));
  }));
  self.skipWaiting();
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (cache) {
    var cached = cache.match(req, { ignoreSearch: true });
    var fresh = fetch(req.url, { cache: 'no-cache' }).then(function (res) {
      if (res.ok) cache.put(req, res.clone());
      return res;
    });
    // ცუდ კავშირზე 3 წამში შენახულ ვერსიაზე გადავდივართ
    var slow = new Promise(function (resolve) { setTimeout(resolve, 3000); })
      .then(function () { return cached; });
    return Promise.race([fresh.catch(function () { return cached; }), slow])
      .then(function (res) { return res || fresh; });
  }));
});
