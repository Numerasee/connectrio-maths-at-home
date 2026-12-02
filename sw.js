/* Connectrio Maths at Home (parents' edition): offline support.
   Change VERSION whenever you upload new files, so families get the update. */
var VERSION = 'cxp-v23';
var SHELL = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/content.js', 'js/acts.js', 'js/models.js', 'js/diagrams.js', 'js/app.js',
  'assets/logo.png', 'assets/fonts/nunito-latin-wght-normal.woff2',
  'assets/icons/icon-192.png', 'assets/icons/icon-512.png'
];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  var isData = /\/data\/.*\.json$/.test(new URL(req.url).pathname);
  if (isData || req.mode === 'navigate') {
    // Network first, so content edits appear straight away; cached copy when offline.
    e.respondWith(fetch(req).then(function (res) {
      var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); return res;
    }).catch(function () { return caches.match(req, { ignoreSearch: true }).then(function (r) { return r || caches.match('index.html'); }); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (res) { var copy = res.clone(); caches.open(VERSION).then(function (c) { c.put(req, copy); }); return res; }).catch(function () { return hit; });
    return hit || net;
  }));
});
