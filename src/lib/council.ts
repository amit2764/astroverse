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
  /** The band the score falls in, which is what colours the label. */
  band: "yes" | "no" | "mixed";
  /** The label that matches the score: Leans Yes, Leans No, Split / Mixed. */
  label: string;
  /** The counts as a sentence, for the card's second line. */
  line: string;
  /** The ratio the score came from, printed so the number is never unexplained. */
  ratio: string;
  /** The same counts in his shape: "4 of 5 Yes · 1 Mixed". */
  tally: string;
  /** The one line the card keeps: "4 of 5 methods lean Yes on this question." */
  summaryLine: string;
}

export function councilOf(leans: Lean[]): Council {
  const yes = leans.filter((lean) => lean === "supportive").length;
  const no = leans.filter((lean) => lean === "challenging").length;
  const mixed = leans.filter((lean) => lean === "mixed").length;
  const total = leans.length;
  // The one formula: a yes counts 100, a mixed reading counts 50, a no counts 0, and the
  // score is that total over the methods that actually ran. Nothing is weighted, so the
  // number can always be rebuilt from the ratio printed beside it.
  const score = total === 0 ? 0 : Math.round(((yes * 100 + mixed * 50) / total));
  // The band is the score's own band, so the label and the number can never disagree:
  // 65 and up reads yes, 35 and down reads no, everything between is split.
  const band: "yes" | "no" | "mixed" = total === 0 ? "mixed" : score >= 65 ? "yes" : score <= 35 ? "no" : "mixed";
  const label = total === 0 ? "No reading yet" : band === "yes" ? "Leans Yes" : band === "no" ? "Leans No" : "Split / Mixed";
  // The sentence adds what the chip does not say. It never repeats the label above it.
  const verdict =
    total === 0
      ? "No method has spoken on this question yet."
      : band === "yes"
        ? "Most of the methods read this as workable."
        : band === "no"
          ? "Most of the methods read this as not yet workable."
          : "The methods disagree, so the score sits in the middle.";
  // The split, without repeating the yes count the ratio beside it already prints.
  const line =
    total === 0
      ? "Open a second method and the score starts."
      : `${no} lean${no === 1 ? "s" : ""} no, ${mixed} mixed.`;
  const ratio =
    total === 0 ? "0 of 0 methods" : `${yes} of ${total} lean${total === 1 ? "s" : ""} yes`;
  const tallyParts = [`${yes} of ${total} Yes`];
  if (mixed > 0) tallyParts.push(`${mixed} Mixed`);
  if (no > 0) tallyParts.push(`${no} No`);
  const tally = total === 0 ? "0 of 0" : tallyParts.join(" \u00b7 ");
  // One line beside the compare link at 390: measured 203px of room at 12px, and every one
  // of these sits inside it with the counts, the word methods and the direction kept.
  const summaryLine =
    total === 0
      ? "No method has answered yet."
      : band === "yes"
        ? `${yes} of ${total} methods lean Yes.`
        : band === "no"
          ? `${no} of ${total} methods lean No.`
          : `${yes} of ${total} methods lean Yes, ${no} No.`;
  return { score, yes, no, mixed, total, verdict, band, label, line, ratio, tally, summaryLine };
}
