import { describe, expect, it } from "vitest";
import { serviceWorkerSource } from "@/lib/service-worker-source";

/** Runs the worker the /sw.js route serves in a small stand-in for a service
 *  worker scope, so the fetch strategy can be tested without a browser. The
 *  version is in the body now, not in the registration URL, so the source is
 *  built here the same way the route builds it. */
function loadWorker(opts: {
  caches: Map<string, Map<string, Response>>;
  online: boolean;
  networkDelayMs?: number;
}) {
  const listeners: Record<string, ((event: unknown) => void)[]> = {};
  const pruned: string[] = [];
  const cacheStore = opts.caches;

  const cachesApi = {
    async open(name: string) {
      if (!cacheStore.has(name)) cacheStore.set(name, new Map());
      const map = cacheStore.get(name)!;
      return {
        async put(key: Request | string, res: Response) {
          map.set(typeof key === "string" ? key : new URL(key.url).pathname, res);
        },
        async match(key: Request | string) {
          return map.get(typeof key === "string" ? key : new URL(key.url).pathname) ?? undefined;
        },
        async add() {},
      };
    },
    async keys() {
      return [...cacheStore.keys()];
    },
    async match(req: Request | string) {
      const path = typeof req === "string" ? req : new URL(req.url).pathname;
      for (const map of cacheStore.values()) if (map.has(path)) return map.get(path);
      return undefined;
    },
    async delete(name: string) {
      pruned.push(name);
      return cacheStore.delete(name);
    },
  };

  const self = {
    location: new URL("https://app.test/sw.js"),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
    addEventListener: (type: string, fn: (event: unknown) => void) => {
      (listeners[type] ??= []).push(fn);
    },
  };

  const fetchImpl = async (req: Request) => {
    if (opts.networkDelayMs) await new Promise((r) => setTimeout(r, opts.networkDelayMs));
    if (!opts.online) throw new Error("offline");
    return new Response("<html>build two</html>", { status: 200 });
  };

  const code = serviceWorkerSource("build-2");
  const run = new Function("self", "caches", "fetch", "Response", "URL", "setTimeout", code);
  run(self, cachesApi, fetchImpl, Response, URL, setTimeout);
  return { listeners, pruned, self, cachesApi };
}

function activate(listeners: Record<string, ((event: unknown) => void)[]>) {
  const waits: Promise<unknown>[] = [];
  const event = { waitUntil: (p: Promise<unknown>) => waits.push(p) };
  for (const fn of listeners.activate ?? []) fn(event);
  return Promise.all(waits);
}

function navigate(listeners: Record<string, ((event: unknown) => void)[]>, path = "/") {
  let responded: Promise<Response> | undefined;
  const event = {
    request: { method: "GET", mode: "navigate", url: `https://app.test${path}` },
    respondWith: (p: Promise<Response>) => {
      responded = p;
    },
  };
  for (const fn of listeners.fetch ?? []) fn(event);
  return responded!;
}

describe("the service worker", () => {
  it("asks the network first for the document, and caches what it gets", async () => {
    const caches = new Map<string, Map<string, Response>>();
    const { listeners } = loadWorker({ caches, online: true });
    const res = await navigate(listeners);
    expect(await res.text()).toContain("build two");
    const current = [...caches.entries()].find(([name]) => name.startsWith("astroverse-v2-"));
    expect(current?.[1].get("/")).toBeTruthy();
  });

  it("falls back to the cached document only when the network fails", async () => {
    const caches = new Map<string, Map<string, Response>>([
      ["astroverse-v2-build-2", new Map([["/", new Response("<html>cached</html>")]])],
    ]);
    const { listeners } = loadWorker({ caches, online: false });
    const res = await navigate(listeners);
    expect(await res.text()).toContain("cached");
  });

  it("does not delete an older build's cache before the new document is stored", async () => {
    const caches = new Map<string, Map<string, Response>>([
      ["astroverse-v2-build-1", new Map([["/", new Response("<html>old</html>")]])],
    ]);
    const { listeners, pruned } = loadWorker({ caches, online: false });
    await navigate(listeners);
    expect(pruned).toEqual([]);
    expect(caches.has("astroverse-v2-build-1")).toBe(true);
  });

  it("drops every other astroverse cache when the worker activates", async () => {
    const caches = new Map<string, Map<string, Response>>([
      ["astroverse-v2-build-1", new Map([["/", new Response("<html>old</html>")]])],
      ["astroverse-v2-build-0", new Map([["/", new Response("<html>older</html>")]])],
      ["unrelated-cache", new Map()],
    ]);
    const { listeners } = loadWorker({ caches, online: true });
    await activate(listeners);
    await new Promise((r) => setTimeout(r, 10));
    expect(caches.has("astroverse-v2-build-1")).toBe(false);
    expect(caches.has("astroverse-v2-build-0")).toBe(false);
    expect(caches.has("unrelated-cache")).toBe(true);
  });

  it("prunes the older build once the new document is stored", async () => {
    const caches = new Map<string, Map<string, Response>>([
      ["astroverse-v2-build-1", new Map([["/", new Response("<html>old</html>")]])],
    ]);
    const { listeners } = loadWorker({ caches, online: true });
    await navigate(listeners);
    await new Promise((r) => setTimeout(r, 10));
    expect(caches.has("astroverse-v2-build-1")).toBe(false);
  });
});
