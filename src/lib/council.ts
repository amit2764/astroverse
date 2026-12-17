/**
 * The Council Score.
 *
 * One question, every method that has been opened on it, and a single number that says
 * how the methods read it together. The score is a straight count, not a weighting:
 * a yes is 100, a mixed reading is 50, a no is 0, and the score is the average over the
 * methods that have spoken. It is deliberately dull arithmetic, because the interesting
 * part is which methods disagree and why, and a clever score would hide that.
 */

import type { Lean } from "./systems/verdict";

export interface Council {
  /** 0 to 100, the average of the methods that have spoken. */
  score: number;
  yes: number;
  no: number;
  mixed: number;
  total: number;
  /** One plain sentence saying what the council reads. */
  verdict: string;
  /** The counts as a sentence, for the card's second line. */
  line: string;
}

export function councilOf(leans: Lean[]): Council {
  const yes = leans.filter((lean) => lean === "supportive").length;
  const no = leans.filter((lean) => lean === "challenging").length;
  const mixed = leans.filter((lean) => lean === "mixed").length;
  const total = leans.length;
  const score = total === 0 ? 0 : Math.round(((yes + mixed * 0.5) / total) * 100);
  const verdict =
    total === 0
      ? "No method has spoken on this question yet."
      : score >= 75
        ? "The council leans yes."
        : score <= 35
          ? "The council leans no."
          : "The council is split.";
  const line =
    total === 0
      ? "Open a second method and the score starts."
      : `${yes} say${yes === 1 ? "s" : ""} yes, ${no} say${no === 1 ? "s" : ""} no, ${mixed} mixed.`;
  return { score, yes, no, mixed, total, verdict, line };
}
