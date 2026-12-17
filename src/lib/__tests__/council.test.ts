import { describe, expect, it } from "vitest";
import { councilOf } from "@/lib/council";

describe("the council score", () => {
  it("averages the methods that have spoken, a yes as 100 and a mixed reading as 50", () => {
    expect(councilOf(["supportive"]).score).toBe(100);
    expect(councilOf(["challenging"]).score).toBe(0);
    expect(councilOf(["mixed"]).score).toBe(50);
    expect(councilOf(["supportive", "challenging"]).score).toBe(50);
    expect(councilOf(["supportive", "supportive", "challenging", "mixed"]).score).toBe(63);
  });

  it("counts each side and says so in a sentence", () => {
    const council = councilOf(["supportive", "supportive", "challenging", "mixed", "mixed"]);
    expect([council.yes, council.no, council.mixed, council.total]).toEqual([2, 1, 2, 5]);
    expect(council.line).toBe("2 say yes, 1 says no, 2 mixed.");
  });

  it("reads the room in one plain sentence", () => {
    expect(councilOf(["supportive", "supportive", "supportive"]).verdict).toBe("The council leans yes.");
    expect(councilOf(["challenging", "challenging"]).verdict).toBe("The council leans no.");
    expect(councilOf(["supportive", "challenging", "mixed"]).verdict).toBe("The council is split.");
  });

  it("says nothing rather than zero when no method has spoken", () => {
    const empty = councilOf([]);
    expect(empty.score).toBe(0);
    expect(empty.total).toBe(0);
    expect(empty.verdict).toBe("No method has spoken on this question yet.");
    expect(empty.line).toBe("Open a second method and the score starts.");
  });

  it("never leaves the 0 to 100 range, whatever the mix", () => {
    const mixes: Array<Array<"supportive" | "mixed" | "challenging">> = [
      ["supportive"], ["mixed", "mixed", "mixed"], ["challenging", "challenging", "supportive"],
      Array(16).fill("mixed") as Array<"mixed">,
    ];
    for (const mix of mixes) {
      const score = councilOf(mix).score;
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    }
  });
});
