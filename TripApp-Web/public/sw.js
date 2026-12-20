/* TripPlanner offline cache (images/static assets + basic app shell).
 * Goal: allow the frontend to be usable for offline testing after a first load.
 */
const VERSION = "v1";
const STATIC_CACHE = `tp-static-${VERSION}`;
const IMAGE_CACHE = `tp-images-${VERSION}`;
const PAGE_CACHE = `tp-pages-${VERSION}`;

const APP_SHELL = ["/", "/index.html", "/favicon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => ![STATIC_CACHE, IMAGE_CACHE, PAGE_CACHE].includes(k))
          .map((k) => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

function isImageRequest(request, url) {
  if (request.destination === "image") return true;
  return /\.(png|jpg|jpeg|gif|webp|avif|svg|ico)(\?.*)?$/i.test(url.pathname);
}

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/assets/") ||
    /\.(js|css|woff2?|ttf|otf|map)(\?.*)?$/i.test(url.pathname)
  );
}

async function cacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request, { ignoreSearch: false });
  if (cached) return cached;
  try {
    const response = await fetch(request);
    // Cache ok and opaque (cross-origin images) responses.
    if (response && (response.ok || response.type === "opaque")) {
      cache.put(request, response.clone()).catch(() => {});
    }
    return response;
  } catch (err) {
    if (cached) return cached;
    throw err;
  }
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);
  const fetchPromise = fetch(request)
    .then((response) => {
      if (response && (response.ok || response.type === "opaque")) {
        cache.put(request, response.clone()).catch(() => {});
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    // Update in background.
    eventWaitVoid(fetchPromise);
    return cached;
  }
  const response = await fetchPromise;
  if (response) return response;
  return cached;
}

function eventWaitVoid(promise) {
  // best-effort background update; nothing to await here
  void promise;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Don't intercept API calls (axios uses XHR anyway, but be safe for fetch-based calls).
  // Let the app's own offlineCache handle JSON search data.
  if (url.pathname.startsWith("/api/")) return;

  // Navigation: network-first, fall back to cached app shell for offline testing.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(PAGE_CACHE);
        try {
          const response = await fetch(request);
          if (response && response.ok) cache.put(request, response.clone()).catch(() => {});
          return response;
        } catch {
          const cached = await cache.match(request);
          if (cached) return cached;
          const shell = await caches.match("/index.html");
          if (shell) return shell;
          return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
        }
      })()
    );
    return;
  }

  // Images (local + cross-origin like Unsplash/hotel photos): cache-first.
  if (isImageRequest(request, url)) {
    event.respondWith(cacheFirst(request, IMAGE_CACHE));
    return;
  }

  // Built static assets: cache-first.
  if (isStaticAsset(url)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE));
    return;
  }

  // Other same-origin GETs: stale-while-revalidate.
  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(request, STATIC_CACHE));
  }
});
