const VERSION = "v2";
const STATIC_CACHE = `static-${VERSION}`;
const PAGES_CACHE = `pages-${VERSION}`;
const OFFLINE_URL = "/offline.html";
// Public, unauthenticated shell — safe to precache at install time so
// even a cold start that's never been online this session (but has
// installed the SW before) can reach a real page instead of
// offline.html. Authenticated pages (/app/*) are NOT precached here —
// they're cached opportunistically as each user actually visits them
// (see the fetch handler below), which naturally keys the cache to
// whatever that browser's own session can already see, instead of
// guessing at install time.
const PRECACHE_URLS = [OFFLINE_URL, "/signin"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((c) => c.addAll(PRECACHE_URLS)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== STATIC_CACHE && k !== PAGES_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // Cross-origin (Supabase, analytics) and API/auth are never touched —
  // authenticated data must always come live from the network.
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/auth/")) return;

  // Page navigations: network first (always freshest when online), cache
  // every successful visit, and on failure serve that page's own last
  // cached copy — not just the generic offline page — so reopening the
  // app cold and offline lands back on the real dashboard/set/etc. it
  // last showed, not a dead end. Only a URL never visited this device
  // falls through to offline.html.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(PAGES_CACHE).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match(OFFLINE_URL))),
    );
    return;
  }

  // Immutable build assets, fonts and icons: serve from cache instantly,
  // refresh in the background.
  if (
    url.pathname.startsWith("/_next/static/") ||
    /\.(?:woff2?|png|jpg|jpeg|svg|webp|avif|ico)$/.test(url.pathname)
  ) {
    event.respondWith(
      caches.open(STATIC_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const network = fetch(req)
          .then((res) => {
            if (res.ok) cache.put(req, res.clone());
            return res;
          })
          .catch(() => cached);
        return cached || network;
      }),
    );
  }
});
