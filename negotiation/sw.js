const CACHE_NAME = "sanya-negotiation-v4";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./cloudbase.full.js",
  "./miaomiaowu-180.png",
  "./miaomiaowu-192.png",
  "./miaomiaowu-512.png",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png"
];

self.addEventListener("install", e => {
  e.waitUntil(
    caches.open(CACHE_NAME)
      .then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* 页面网络优先（加时间戳绕过 CDN 缓存），离线回退缓存壳；
   静态资源缓存优先，CloudBase 云端请求完全不拦截。 */
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET") return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  const accept = e.request.headers.get("accept") || "";
  const isPage = e.request.mode === "navigate" || accept.indexOf("text/html") !== -1;

  if (isPage) {
    const u = new URL(url.href);
    u.searchParams.set("_v", Date.now());
    e.respondWith(
      fetch(u.href, { cache: "no-store" }).then(res => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then(c => c.put("./index.html", clone));
        }
        return res;
      }).catch(() => caches.match("./index.html"))
    );
    return;
  }

  e.respondWith(
    caches.match(e.request).then(hit => hit || fetch(e.request).then(res => {
      if (res && res.ok) {
        const clone = res.clone();
        caches.open(CACHE_NAME).then(c => c.put(e.request, clone));
      }
      return res;
    }))
  );
});
