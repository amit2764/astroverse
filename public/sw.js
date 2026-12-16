/* The app is cached after the first visit so a repeat open does not wait on the
   network. Two rules keep a deploy from ever leaving a phone holding a document
   whose code has been deleted:

   1. The document is network-first. A phone that is online always gets the
      build that matches the chunks it can actually fetch; the cache is the
      offline fallback, not the default.
   2. Old caches are pruned only after a new document has been stored, never on
      activate. The previous build's chunks stay available while its document
      may still be on screen. */
const VERSION = new URL(self.location.href).searchParams.get("v") || "dev";
const GENERATION = "v2";
const CACHE = `astroverse-${GENERATION}-${VERSION}`;
const NETWORK_TIMEOUT = 4000;

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

async function pruneOtherCaches() {
  const keys = await caches.keys();
  await Promise.all(
    keys.filter((k) => k !== CACHE && k.startsWith("astroverse-")).map((k) => caches.delete(k))
  );
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const immutable =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/topics/") ||
    url.pathname.startsWith("/day/") ||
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

  if (req.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE);
        const network = fetch(req).then(async (res) => {
          if (res && res.ok) {
            await cache.put("/", res.clone());
            // Only now is it safe to drop the previous build.
            void pruneOtherCaches();
          }
          return res;
        });
        const timeout = new Promise((resolve) => setTimeout(() => resolve(null), NETWORK_TIMEOUT));
        const fresh = await Promise.race([network.catch(() => null), timeout]);
        if (fresh) return fresh;
        const cached = await cache.match("/");
        if (cached) return cached;
        const late = await network.catch(() => null);
        return late || Response.error();
      })()
    );
  }
});
