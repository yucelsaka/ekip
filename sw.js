// PRATİKON sayım bildirimi
// sayfa telefonda saklanır, internet yokken de açılır
var DEPO = 'pratikon-3', DOSYA = ['./', 'okuyucu.js', 'icon-192.png', 'manifest.json', 'manifest-ios.json'];
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(DEPO).then(function (d) { return d.addAll(DOSYA); })); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  var ana = r.mode === 'navigate', ad = ana ? './' : r;          // kişisel bağlantı depoya yazılmaz
  var ag = fetch(r).then(function (c) {
    if (c.ok) { var k = c.clone(); e.waitUntil(caches.open(DEPO).then(function (d) { return d.put(ana ? './' : u.pathname, k); })); }
    return c;
  });
  var bekle = new Promise(function (t) { setTimeout(t, 4000); });
  e.respondWith(Promise.race([ag, bekle]).catch(function () {}).then(function (c) {
    return c && c.ok ? c : caches.match(ana ? './' : u.pathname).then(function (s) { return s || c || ag; });
  }));
});
// bildirimin ulaştığını ve açıldığını yöneticinin listesine yazar
function iz(d, ne) {
  if (!d || !d.i || !/^https:\/\/script\.google\.com\//.test(d.u || '')) return null;
  return fetch(d.u + '?n=' + encodeURIComponent(d.i) + '&d=' + ne, { mode: 'no-cors' }).catch(function () {});
}
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.b || 'Sayım zamanı', {
    body: d.m || 'Saymak için dokun.', icon: 'icon-192.png', tag: d.g || 'sayim', renotify: true, vibrate: [300, 150, 300], lang: 'tr', data: { i: d.i, u: d.u, h: d.h }
  }).then(function () { return iz(d, 'u'); }));
});
self.addEventListener('notificationclick', function (e) {
  var gt = { h: String((e.notification.data || {}).h || ''), t: Date.now() };      // dokunulan bildirimin ekranı
  e.notification.close();
  if (gt.h) e.waitUntil(caches.open('pratikon-git').then(function (d) { return d.put('git', new Response(JSON.stringify(gt))); }));   // uygulama kapalıysa açılınca buradan okur
  e.waitUntil(iz(e.notification.data, 'o'));
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (l) {
    var c = l.filter(function (x) { return x.visibilityState === 'visible'; })[0] || l[0], ac = function () { return self.clients.openWindow(self.registration.scope); };
    if (!c) return ac();
    return c.focus().then(function (p) { (p || c).postMessage({ pkod: 'bildirim', git: gt }); }).catch(ac);      // uzun süre arkada kalmış sayfa kendini yeniler
  }));
});