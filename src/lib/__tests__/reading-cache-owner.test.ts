import { afterEach, describe, expect, it } from "vitest";
import { setCacheOwner, cacheKey, readCached, writeCached, clearCache } from "../reading-cache";

/** The on-device answers belong to one account: a second account on the same browser must
 *  not open what the first one cached. */
describe("the reading cache belongs to an account", () => {
  const store = new Map<string, string>();
  const localStorageStub = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  };

  afterEach(() => {
    store.clear();
    clearCache();
  });

  it("gives two accounts different keys for the same reading", () => {
    const parts = ["reading", { birthDate: "1994-12-19" }, "marriage", "celtic", null];
    setCacheOwner("tg_1");
    const first = cacheKey(parts);
    setCacheOwner("tg_2");
    const second = cacheKey(parts);
    expect(first).not.toBe(second);
  });

  it("drops what the previous account cached when the account changes", () => {
    (globalThis as { window?: unknown }).window = { localStorage: localStorageStub } as unknown as Window;
    setCacheOwner("tg_1");
    const key = cacheKey(["reading", "marriage"]);
    writeCached(key, { reading: "paid" });

    setCacheOwner("tg_2");
    // The old key is gone, and the new account's key for the same reading is a different one.
    expect(readCached(key)).toBeNull();
    expect(readCached(cacheKey(["reading", "marriage"]))).toBeNull();
  });

  it("keeps the same account's answers across a re-sign-in", () => {
    (globalThis as { window?: unknown }).window = { localStorage: localStorageStub } as unknown as Window;
    setCacheOwner("tg_1");
    const key = cacheKey(["reading", "marriage"]);
    writeCached(key, { reading: "paid" });
    setCacheOwner("tg_1");
    expect(readCached<{ reading: string }>(key)).toEqual({ reading: "paid" });
  });
});
