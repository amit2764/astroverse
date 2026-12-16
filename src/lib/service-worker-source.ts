/**
 * The service worker's body, with its version written into the file itself.
 *
 * The version used to travel in the registration URL, as `?v=<build>`, and that
 * could not fix a phone whose document came from an older deploy. The bytes of
 * `/sw.js` were identical on every build, so the browser's update check fetched
 * a worker it already had, installed nothing, and left the phone on a worker
 * whose cached document pointed at chunks that no longer exist. The only code
 * that could register the new version lived in the app that could not load.
 *
 * Writing the version into the body means the bytes change on every deploy, so
 * any navigation fetches a worker that differs, installs it, and takes over
 * through the skipWaiting and clients.claim below. A dead document recovers on
 * its next open without needing to run any of its own JavaScript.
 *
 * Two rules keep a deploy from leaving a phone holding a document whose code has
 * been deleted:
 *
 * 1. The document is network-first. A phone that is online always gets the build
 *    that matches the chunks it can actually fetch; the cache is the offline
 *    fallback, not the default.
 * 2. A worker that takes over drops every other astroverse- cache, on activate as
 *    well as after a store. Activating only happens when a different build's
 *    worker has taken over, and a phone that never completes a store would
 *    otherwise keep a dead cache forever, so activate is the one moment that
 *    always runs.
 */
export function serviceWorkerSource(version: string): string {
  return `/* Generated per deploy: the version below is the deploy it was built from. */
const VERSION = ${JSON.stringify(version)};
const GENERATION = "v2";
const CACHE = \`astroverse-\${GENERATION}-\${VERSION}\`;
const NETWORK_TIMEOUT = 4000;

self.addEventListener("install", (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      await pruneOtherCaches();
    })()
  );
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
    /\\.(?:woff2?|css|js|webp|png|ico|svg)$/.test(url.pathname);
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
            // A build that completes a store has proved it can fetch its own
            // chunks, so the previous build's cache can go now.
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
`;
}
