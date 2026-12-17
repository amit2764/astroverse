import { describe, expect, it } from "vitest";
import { composeVerdict, type Lean } from "../verdict";
import { TOPICS } from "../catalog";

/**
 * A health or money reading sits in front of a decision the app has no business clearing.
 * The verdict itself has to say what it is, and no pill, headline or next step may tell
 * anyone that care, treatment, borrowing or investing can safely wait or be skipped.
 */
const LEANS: Lean[] = ["supportive", "mixed", "challenging"];
const WINDOW = { from: "2027-01-05", to: "2027-02-02", label: "the running cycle favours this" };

function verdictFor(topicId: "health" | "money", lean: Lean) {
  const topic = TOPICS.find((t) => t.id === topicId)!;
  return composeVerdict({
    topicId,
    lean,
    window: WINDOW,
    confidence: "moderate",
    question: topic.question,
    honesty: null,
  } as Parameters<typeof composeVerdict>[0]);
}

describe("health and money verdicts", () => {
  for (const topicId of ["health", "money"] as const) {
    for (const lean of LEANS) {
      const verdict = verdictFor(topicId, lean);

      it(`${topicId}/${lean} says at the verdict that it is a reading, not advice`, () => {
        expect(verdict.caution).toBeTruthy();
        const caution = verdict.caution!.toLowerCase();
        expect(caution).toContain(topicId === "health" ? "not medical advice" : "not financial advice");
        expect(caution).toMatch(/reading of your chart/);
      });

      it(`${topicId}/${lean} never says it is safe to wait, skip or stop`, () => {
        const surface = [verdict.pill, verdict.qualifier, verdict.headline, verdict.takeaway, ...verdict.actions.map((a) => a.text)]
          .join(" ")
          .toLowerCase();
        expect(surface).not.toMatch(/\bsafe\b/);
        expect(surface).not.toMatch(/no need to/);
        expect(surface).not.toMatch(/skip (the|your|a) (check|appointment|dose|treatment)/);
        expect(surface).not.toMatch(/stop (your|the|taking)/);
        expect(surface).not.toMatch(/\bnothing here is alarming\b/);
      });

      it(`${topicId}/${lean} does not recommend investing, borrowing or lending`, () => {
        const surface = [verdict.headline, verdict.takeaway, ...verdict.actions.map((a) => a.text)].join(" ").toLowerCase();
        expect(surface).not.toMatch(/\binvest\b|\binvesting\b/);
        expect(surface).not.toMatch(/\bborrow\b|\bborrowing\b/);
        expect(surface).not.toMatch(/\bfund it\b|\bput (your )?money to work\b/);
      });
    }
  }

  it("turns a method's ACT NOW into ACT WITH CARE on health and money, and nowhere else", () => {
    const decision = { pill: "ACT NOW", qualifier: "the judgment favours moving" };
    for (const topicId of ["health", "money"] as const) {
      const verdict = composeVerdict({
        topicId,
        lean: "supportive",
        window: WINDOW,
        confidence: "moderate",
        decision,
      } as Parameters<typeof composeVerdict>[0]);
      expect(verdict.pill).toBe("ACT WITH CARE");
      expect(verdict.qualifier).toBe("the judgment favours moving");
    }
    for (const topicId of ["career", "business", "marriage"] as const) {
      const verdict = composeVerdict({
        topicId,
        lean: "supportive",
        window: WINDOW,
        confidence: "moderate",
        decision,
      } as Parameters<typeof composeVerdict>[0]);
      expect(verdict.pill).toBe("ACT NOW");
    }
  });

  it("keeps the caution off the topics that do not need it", () => {
    for (const topicId of ["marriage", "business", "career", "study", "relationships", "family"] as const) {
      const topic = TOPICS.find((t) => t.id === topicId)!;
      const verdict = composeVerdict({
        topicId,
        lean: "supportive",
        window: WINDOW,
        confidence: "moderate",
        question: topic.question,
        honesty: null,
      } as Parameters<typeof composeVerdict>[0]);
      expect(verdict.caution).toBeNull();
    }
  });
});
