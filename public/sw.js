/* WRepTrack service worker.
 *
 * What it does (and deliberately does NOT do):
 *  - Keeps a copy of public, non-personal files only: the app's own scripts and styles (/_next/static/), the
 *    exercise illustrations (/exercises/*.svg) and the app icons. They load faster and survive a bad signal.
 *  - If a page cannot be reached (no connection), it shows /offline.html, a small static page.
 *  - It NEVER stores pages, server answers, account data or weights. Nothing personal is ever cached here.
 *  - Weights saved without a signal are kept by the page itself (see src/features/offline), not by this file.
 */
const VERSION = "v1";
const CACHE = `wreptrack-static-${VERSION}`;
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icon.svg"];
const MAX_ENTRIES = 200;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n.startsWith("wreptrack-") && n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

function isPublicAsset(url) {
  const p = url.pathname;
  return (
    p.startsWith("/_next/static/") ||
    (p.startsWith("/exercises/") && p.endsWith(".svg")) ||
    p.startsWith("/icons/") ||
    p === "/icon.svg" ||
    p === "/apple-icon.png"
  );
}

// never evict the precached files (the offline page must always survive)
const KEEP = new Set(PRECACHE.map((p) => new URL(p, self.location.origin).href));

async function trim(cache) {
  const keys = (await cache.keys()).filter((r) => !KEEP.has(r.url));
  for (let i = 0; i < keys.length - MAX_ENTRIES; i++) await cache.delete(keys[i]);
}

async function cacheFirst(request) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(request);
  if (hit) return hit;
  const response = await fetch(request);
  if (response.status === 200 && response.type === "basic" && !response.redirected) {
    await cache.put(request, response.clone());
    await trim(cache);
  }
  return response;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return; // saving a weight is a POST: never touched here
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(OFFLINE_URL)) || Response.error()),
    );
    return;
  }
  // a query string means a different file to the cache: only plain public paths are kept
  if (!url.search && isPublicAsset(url)) event.respondWith(cacheFirst(request));
});
