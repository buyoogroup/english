// 아파트홈 앱 설치용 서비스 워커: 아무것도 저장하지 않고 화면은 항상 최신 서버 내용으로 열림
// 휴대폰 알림(웹 푸시)을 받아 보여 주고, 누르면 해당 화면을 열어요
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', function () {});
self.addEventListener('push', function (e) {
  var d = {};
  try { d = e.data ? e.data.json() : {}; } catch (x) { d = { body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || '아파트홈', {
    body: d.body || '새 알림이 있어요',
    icon: '/icons/apple-touch-icon.png',
    badge: '/icons/apple-touch-icon.png',
    tag: d.tag || 'apthome',
    data: { url: d.url || '/#/home' },
  }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = new URL((e.notification.data && e.notification.data.url) || '/#/home', self.location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (ws) {
    for (var i = 0; i < ws.length; i++) {
      var w = ws[i];
      if (w.url.indexOf(self.location.origin) !== 0) continue;
      var same = new URL(w.url).pathname.replace(/\/index\.html$/, '/') === new URL(url).pathname.replace(/\/index\.html$/, '/');
      if (same) { w.postMessage({ ahGo: url }); return w.focus(); }
      if (w.navigate) return w.focus().then(function (f) { return (f || w).navigate(url); }).catch(function () { return self.clients.openWindow(url); });
    }
    return self.clients.openWindow(url);
  }));
});
