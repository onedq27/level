// ინტერნეტით: ყოველთვის ახალი ვერსია. ინტერნეტის გარეშე: ბოლოს შენახული.
var CACHE = 'level-v13';
var FILES = ['./', 'index.html', 'style.css', 'game.js', 'app.js',
  'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png'];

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
