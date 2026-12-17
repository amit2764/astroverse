import { describe, expect, it } from "vitest";
import { composeVerdict, type Confidence, type Lean } from "../verdict";
import { TOPICS } from "../catalog";

/**
 * The words beside a badge add what the badge cannot say, and nothing else.
 *
 * His 01:42 brief: "the conditions are with you, but not in the near term" sat beside a HOLD
 * badge, which told the reader the opposite of the badge. Every qualifier is now held to two
 * rules: it never restates the badge word, and under a HOLD it never says the conditions are
 * with the reader.
 */
const LEANS: Lean[] = ["supportive", "mixed", "challenging"];
const CONFIDENCES: Confidence[] = ["low", "moderate", "high"];

describe("the qualifier beside a badge", () => {
  it("never repeats the badge and never says the conditions favour a hold", () => {
    const bad: string[] = [];
    for (const topic of TOPICS) {
      for (const lean of LEANS) {
        for (const confidence of CONFIDENCES) {
          const verdict = composeVerdict({ topicId: topic.id, lean, confidence, window: null });
          const qualifier = verdict.qualifier.toLowerCase();
          const pill = verdict.pill.toLowerCase();
          if (qualifier.includes(pill)) bad.push(`${topic.id}/${lean}/${confidence}: repeats "${verdict.pill}"`);
          if (verdict.pill === "HOLD" && /with you|favou?r/.test(qualifier)) bad.push(`${topic.id}/${lean}/${confidence}: favours under a HOLD`);
          if (/the conditions are/.test(qualifier)) bad.push(`${topic.id}/${lean}/${confidence}: restates the conditions`);
        }
      }
    }
    expect(bad, bad.join("\n")).toEqual([]);
  });

  it("says only the timing when a yes is pushed out of the near term", () => {
    const far = new Date(Date.now() + 5 * 365 * 24 * 3600 * 1000).toISOString().slice(0, 10);
    const verdict = composeVerdict({
      topicId: "marriage",
      lean: "supportive",
      confidence: "moderate",
      window: { from: far, to: far, label: "a slow transit." },
    });
    expect(verdict.pill).toBe("HOLD");
    expect(verdict.qualifier).toBe("not before the date below");
  });
});
