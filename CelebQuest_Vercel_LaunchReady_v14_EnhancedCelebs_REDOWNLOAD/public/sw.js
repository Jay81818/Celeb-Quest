// CelebQuest Service Worker
const VERSION = (new URL(self.location.href)).searchParams.get("v") || "cq";
const STATIC_CACHE = `${VERSION}-static`;

const STATIC_ASSETS = [
  "/",
  "/index.html",
  "/style.css",
  "/script.js",
  "/logo.png",
  "/favicon.png",
  "/celebrities.json",
  "/robots.txt",
  "/sitemap.xml",
  "/manifest.webmanifest"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => {
      if (!k.startsWith(VERSION)) return caches.delete(k);
    }));
    await self.clients.claim();
  })());
});

// Network-first for /api, stale-while-revalidate for static
self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET") return;

  if (url.pathname.startsWith("/api/")) {
    event.respondWith((async () => {
      try {
        return await fetch(req);
      } catch {
        const cached = await caches.match(req);
        return cached || new Response(JSON.stringify({ error: "offline" }), { status: 503 });
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(STATIC_CACHE);
    const cached = await cache.match(req);
    const fetched = fetch(req).then((res) => {
      if (res && res.status === 200) cache.put(req, res.clone());
      return res;
    }).catch(() => cached);
    return cached || fetched;
  })());
});
