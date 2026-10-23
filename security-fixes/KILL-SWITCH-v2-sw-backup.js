// QREndless cleanup worker - KILL-SWITCH-v2 (no fetch handler on purpose =
// zero interception, zero caching, zero behavior change for the user).
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    var names = await caches.keys();
    await Promise.all(names.map(function (n) { return caches.delete(n); }));
    await self.registration.unregister();
    var tabs = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    tabs.forEach(function (tab) { try { tab.navigate(tab.url); } catch (e) {} });
  })());
});
