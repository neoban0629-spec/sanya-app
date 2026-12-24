const CACHE_NAME = "miaomiaowu-hero-v2";
const ASSETS = ["./", "./index.html", "./cloudbase.full.js", "./manifest.webmanifest", "../iphone/icon-192.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE_NAME).then(c => c.addAll(ASSETS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

/* 页面网络优先，保证每次打开都是最新版；离线时回退缓存 */
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  const accept = e.request.headers.get("accept") || "";
  const isPage = (e.request.mode === "navigate") || accept.indexOf("text/html") !== -1;
  if (isPage) {
    const u = new URL(url.href);
    u.searchParams.set("_v", Date.now());
    e.respondWith(
      fetch(u.href, { cache: "no-store" }).then(res => {
        if (res && res.ok && url.origin === location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => caches.match(e.request).then(c => c || caches.match("./index.html")))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(cached => {
      const fetched = fetch(e.request).then(res => {
        if (res && res.ok && url.origin === location.origin) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
        }
        return res;
      }).catch(() => cached);
      return cached || fetched;
    })
  );
});
