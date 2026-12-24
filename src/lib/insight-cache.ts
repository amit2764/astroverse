import { withProof } from "@/lib/pay/proof";
import { appDayIso } from "@/lib/app-day";
import { getCacheOwner } from "@/lib/reading-cache";
/** The day's reading for one profile is the same for the whole day, so the
 *  browser asks for it once and every screen after that reads the same answer
 *  instead of starting a second round trip. */
const store = new Map<string, Promise<unknown>>();
let storeOwner: string | null = null;

/**
 * The day's answer depends on who asked: Today carries the paid periods for an account that
 * holds Pro and nothing for one that does not. So the account is part of the key, and a
 * change of account empties the store rather than leaving one person's answer to be read by
 * the next.
 */
function keyOf(birth: unknown, kind: string): string {
  const owner = getCacheOwner();
  if (storeOwner !== null && owner !== storeOwner) store.clear();
  storeOwner = owner;
  const day = appDayIso();
  return `${owner}|${kind}|${day}|${JSON.stringify(birth)}`;
}

/** One request, with a second attempt when the first never reached the server.
 *  A dropped connection - a cold start, a sleeping laptop, a window that was not
 *  the front tab - is worth one more try before the screen says anything. */
async function post(birth: unknown, kind: string): Promise<Response> {
  const body = JSON.stringify(withProof({ birth, kind }));
  try {
    return await fetch("/api/insight", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
  } catch {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return fetch("/api/insight", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
  }
}

export function fetchInsight<T>(birth: unknown, kind: string): Promise<T> {
  const key = keyOf(birth, kind);
  const hit = store.get(key);
  if (hit) return hit as Promise<T>;
  const promise = post(birth, kind)
    .then(async (res) => {
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not read the sky.");
      return json;
    })
    .catch((err) => {
      store.delete(key);
      // A request that never completed has no server message: `fetch` rejects with
      // "Failed to fetch", which tells a reader nothing and looks like a crash. Say
      // what happened in words, and keep the real reason in the console.
      if (err instanceof TypeError) {
        console.warn("insight request did not complete", err);
        throw new Error("AstroVerse could not reach its server. Nothing you have saved is lost: try again.");
      }
      throw err;
    });
  store.set(key, promise);
  return promise as Promise<T>;
}

/** Warm the cache before a screen asks for it. */
export function prefetchToday(birth: unknown): void {
  void fetchInsight(birth, "today").catch(() => {});
  void fetchInsight(birth, "panchang").catch(() => {});
}
