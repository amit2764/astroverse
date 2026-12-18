import { afterEach, describe, expect, it, vi } from "vitest";
import { setCacheOwner, clearCache } from "../reading-cache";

/** Today carries the paid periods for an account that holds Pro and nothing for one that
 *  does not, so the day's answer is stored per account. */
describe("the day's answer is kept per account", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    clearCache();
  });

  it("asks again for a different account with the same inputs", async () => {
    const calls: string[] = [];
    vi.stubGlobal("fetch", async (_url: string, init?: { body?: string }) => {
      calls.push(init?.body ?? "");
      return new Response(JSON.stringify({ today: {}, periods: { Weekly: {} } }), { status: 200 });
    });
    const { fetchInsight } = await import("../insight-cache");

    const birth = { birthDate: "1994-12-19", timeZone: "Asia/Kolkata" };
    setCacheOwner("tg_1");
    await fetchInsight(birth, "today");
    expect(calls).toHaveLength(1);

    // Same account, same inputs: answered from the store, no second round trip.
    await fetchInsight(birth, "today");
    expect(calls).toHaveLength(1);

    // A different account with the same inputs must not read the first one's answer.
    setCacheOwner("tg_2");
    await fetchInsight(birth, "today");
    expect(calls).toHaveLength(2);
  });
});
