const CACHE = "isolar-app";
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./","index.html","config.js","app.js","app.css","manifest.webmanifest","../img/sol-home-1100.webp","assets/archivo-latin-wdth-normal.woff2"])).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) caches.open(CACHE).then((c) => c.put(e.request, r));
        return r.clone();
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true })),
  );
});
