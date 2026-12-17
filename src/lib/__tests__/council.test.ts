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
    expect(council.line).toBe("1 leans no, 2 mixed.");
  });

  it("reads the room in one plain sentence", () => {
    expect(councilOf(["supportive", "supportive", "supportive"]).verdict).toBe("Most of the methods read this as workable.");
    expect(councilOf(["challenging", "challenging"]).verdict).toBe("Most of the methods read this as not yet workable.");
    expect(councilOf(["supportive", "challenging", "mixed"]).verdict).toBe("The methods disagree, so the score sits in the middle.");
  });

  it("prints the ratio the score came from, so the number is never unexplained", () => {
    const council = councilOf(["supportive", "supportive", "supportive", "mixed", "challenging"]);
    expect(council.ratio).toBe("3 of 5 lean yes");
    expect(council.score).toBe(70);
  });

  it("prints his tally shape and his one summary line", () => {
    const council = councilOf(["supportive", "supportive", "supportive", "supportive", "mixed"]);
    expect(council.tally).toBe("4 of 5 Yes \u00b7 1 Mixed");
    expect(council.summaryLine).toBe("4 of 5 methods lean Yes.");
    expect(councilOf(["challenging", "challenging"]).tally).toBe("0 of 2 Yes \u00b7 2 No");
    expect(councilOf(["challenging", "challenging"]).summaryLine).toBe("2 of 2 methods lean No.");
  });

  it("keeps the summary line short enough to sit beside the compare link at 390", () => {
    // Measured in the browser: 203px of room at 12px. Every mix of sixteen methods has to
    // stay inside that, so the row never wraps to a second line.
    const worst: string[] = [];
    for (let yes = 0; yes <= 16; yes += 1) {
      for (let no = 0; yes + no <= 16; no += 1) {
        const mixed = 16 - yes - no;
        const leans = [...Array(yes).fill("supportive"), ...Array(mixed).fill("mixed"), ...Array(no).fill("challenging")];
        const line = councilOf(leans).summaryLine;
        if (line.length > 34) worst.push(`${line} (${line.length})`);
      }
    }
    expect(worst, worst.slice(0, 5).join("\n")).toEqual([]);
  });

  it("bands the label to the score, so the two can never disagree", () => {
    expect(councilOf(["supportive", "supportive", "mixed"]).label).toBe("Leans Yes");
    expect(councilOf(["supportive", "supportive", "mixed"]).band).toBe("yes");
    expect(councilOf(["challenging", "challenging", "mixed"]).label).toBe("Leans No");
    expect(councilOf(["challenging", "challenging", "mixed"]).band).toBe("no");
    expect(councilOf(["supportive", "challenging"]).label).toBe("Split / Mixed");
    expect(councilOf(["supportive", "challenging"]).band).toBe("mixed");
    for (let yes = 0; yes <= 10; yes += 1) {
      for (let mixed = 0; mixed + yes <= 10; mixed += 1) {
        const leans = [...Array(yes).fill("supportive"), ...Array(mixed).fill("mixed"), ...Array(10 - yes - mixed).fill("challenging")];
        const c = councilOf(leans);
        const expected = c.score >= 65 ? "Leans Yes" : c.score <= 35 ? "Leans No" : "Split / Mixed";
        expect(c.label, `${yes} yes, ${mixed} mixed, score ${c.score}`).toBe(expected);
      }
    }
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
