import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/** Runs public/sw.js in a small stand-in for a service worker scope, so the
 *  fetch strategy can be tested without a browser. */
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
    location: new URL("https://app.test/sw.js?v=build-2"),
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

  const code = readFileSync(join(process.cwd(), "public/sw.js"), "utf8");
  const run = new Function("self", "caches", "fetch", "Response", "URL", "setTimeout", code);
  run(self, cachesApi, fetchImpl, Response, URL, setTimeout);
  return { listeners, pruned };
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
