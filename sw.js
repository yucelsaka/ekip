// PRATİKON sayım bildirimi
// sayfa telefonda saklanır, internet yokken de açılır
var DEPO = 'pratikon-5', DOSYA = ['./', 'okuyucu.js', 'qrcode.js', 'icon-192.png', 'manifest.json', 'manifest-ios.json'];
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(DEPO).then(function (d) { return d.addAll(DOSYA.map(function (x) { return new Request(x, { cache: 'reload' }); })); })); });
self.addEventListener('activate', function (e) { e.waitUntil(Promise.all([self.clients.claim(), caches.keys().then(function (l) { return Promise.all(l.filter(function (x) { return /^pratikon-\d+$/.test(x) && x !== DEPO; }).map(function (x) { return caches.delete(x); })); })])); });
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== self.location.origin) return;
  var ana = r.mode === 'navigate', ad = ana ? './' : r;          // kişisel bağlantı depoya yazılmaz
  var ag = (ana ? fetch(r.url, { cache: 'no-cache', credentials: 'same-origin' }) : fetch(r)).then(function (c) {          // sayfa hep tazesinden sorulur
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
// uygulama simgesindeki sayı: son açılıştan beri gelen bildirim, yalnız yönetici telefonunda. Uygulama açılınca sayfa sıfırlar
var SIRA = Promise.resolve();
function rozet() {
  if (!self.navigator.setAppBadge) return SIRA;
  SIRA = SIRA.then(function () { return Promise.all([caches.open('pratikon-git'), self.clients.matchAll({ type: 'window', includeUncontrolled: true })]); }).then(function (r) {
    if (r[1].some(function (c) { return c.visibilityState === 'visible'; })) return;       // ekran zaten açık
    return r[0].match('sayi').then(function (izin) { return izin ? r[0].match('rozet') : null; }).then(function (c) { return c === null ? '' : c ? c.text() : '0'; }).then(function (t) {
      if (t === '') return;                                                               // sayı yalnız yönetici telefonunda
      var n = (parseInt(t, 10) || 0) + 1;
      return r[0].put('rozet', new Response(String(n))).then(function () { return self.navigator.setAppBadge(n); });
    });
  }).catch(function () {});
  return SIRA;
}
self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data.json(); } catch (x) {}
  e.waitUntil(rozet());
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