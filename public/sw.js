/* The app is cached after the first visit so the second open is instant.
   The cache is named after the build, so a new deploy installs a new cache and
   the old one is deleted on activate rather than served stale. */
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
// The prefix carries a generation. Bumping it guarantees that a phone holding
// a document from an older build starts from nothing rather than from a
// half-deleted cache.
const GENERATION = "v2";
const CACHE = `astroverse-${GENERATION}-${VERSION}`;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      try {
        await cache.add("/");
      } catch {
        /* The shell is cached on the first navigation instead. */
      }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Everything under /_next/static is hashed and immutable, and so are the
  // plates and the fonts: cache first, no network at all once they are in.
  const immutable =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/topics/") ||
    /\.(?:woff2?|css|js|webp|png|ico|svg)$/.test(url.pathname);
  if (immutable) {
    event.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE).then((c) => c.put(req, copy));
            }
            return res;
          })
      )
    );
    return;
  }

  // The document: answer from the cache immediately so a repeat open paints
  // with no network wait, and refresh it in the background for the next time.
  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const cached = await cache.match("/");
        const network = fetch(req)
          .then((res) => {
            if (res.ok) cache.put("/", res.clone());
            return res;
          })
          .catch(() => null);
        if (cached) return cached;
        const fresh = await network;
        return fresh || Response.error();
      })()
    );
  }
});
