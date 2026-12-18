// The comparison screen's two jobs, in one place: one ruling for the whole
// field, and one distinct line for every method that made it.
//
// The ruling is a rule, not a tally, and the rule is short enough to print on
// the card:
//
//   1. A side needs more than half of the methods that took a side to rule alone.
//   2. Without that, the ruling goes to the side that blocks, because a decision
//      screen cannot read "no majority" as permission to act.
//   3. Where hold and no are level, hold carries it: waiting can be undone, acting
//      cannot.
//
// Nothing is weighted. Every vote counts once, so a reader can rebuild the ruling
// from the counts printed beside it, which is what makes it a ruling rather than
// an opinion the app asserts.

import type { TopicId } from "./catalog";
import { topicCopy, verdictKind, type Lean } from "./verdict";

export type RulingBand = "yes" | "hold" | "no" | "none";
export type VoteSide = "yes" | "hold" | "mixed" | "no";

/** One method's vote: what the reader sees on its badge. */
export interface Vote {
  label: string;
  pill: string;
}

export interface Ruling {
  band: RulingBand;
  /** The card's own pill, in the app's badge words: "HOLD - Wait". */
  pill: string;
  /** How it was decided: "Clear majority" or "Split field". */
  kicker: string;
  counts: Record<VoteSide, number>;
  /** The methods that took a side: yes + hold + no. */
  valid: number;
  /** Every method that answered, mixed included. */
  total: number;
  /** The votes a side needs to rule alone: more than half of valid. */
  threshold: number;
  /** True when the split rule decided it rather than a majority. */
  tieBreak: boolean;
  /** The rule, in the card's words. Shown only where it had to break a split. */
  ruleLine: string | null;
  /** One sentence: the ruling, and why the field produced it. */
  bottomLine: string;
  /** What to do this week. */
  thisWeek: string;
  /** What to leave alone. */
  defer: string;
  /** Which side carries the ruling, and which methods are on it. */
  deciding: string;
  /** Method names per side, in the order they answered. */
  sides: Record<VoteSide, string[]>;
}

const PILL: Record<RulingBand, string> = {
  yes: "YES - Favoured",
  hold: "HOLD - Wait",
  no: "NO - Against",
  none: "NO RULING",
};

const LEAN: Record<RulingBand, Lean> = {
  yes: "supportive",
  hold: "mixed",
  no: "challenging",
  none: "mixed",
};

const DEFER: Record<RulingBand, string> = {
  yes: "Nothing on this question. The timing line still sets the date.",
  hold: "The commitment itself, until the methods that block turn.",
  no: "The move itself. Come back when the blocking methods turn.",
  none: "Everything, until a method takes a side.",
};

/** "Western", "Western and Vedic", "Western, Vedic and 4 more". */
export function nameList(names: string[], max = 3): string {
  if (!names.length) return "no method";
  if (names.length === 1) return names[0];
  if (names.length <= max) return `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  return `${names.slice(0, max).join(", ")} and ${names.length - max} more`;
}

/**
 * Turn the field's votes into one ruling.
 *
 * `votes` is every method that answered, in screen order, so the names printed
 * on the card are the names the list prints.
 */
export function rulingOf(votes: Vote[], topicId: TopicId): Ruling {
  const counts: Record<VoteSide, number> = { yes: 0, hold: 0, mixed: 0, no: 0 };
  const sides: Record<VoteSide, string[]> = { yes: [], hold: [], mixed: [], no: [] };
  for (const vote of votes) {
    const kind = verdictKind(vote.pill);
    counts[kind] += 1;
    sides[kind].push(vote.label);
  }
  const valid = counts.yes + counts.hold + counts.no;
  const total = valid + counts.mixed;

  if (valid === 0) {
    return {
      band: "none",
      pill: PILL.none,
      kicker: "No votes",
      counts,
      valid,
      total,
      threshold: 0,
      tieBreak: false,
      ruleLine: null,
      bottomLine: "None of the methods took a side on this question, so there is nothing to rule on.",
      thisWeek: topicCopy(topicId, "mixed").step,
      defer: DEFER.none,
      deciding: "No side carries it yet.",
      sides,
    };
  }

  const threshold = Math.floor(valid / 2) + 1;
  const blocking = counts.hold + counts.no;
  const majority: RulingBand | null =
    counts.yes >= threshold ? "yes" : counts.hold >= threshold ? "hold" : counts.no >= threshold ? "no" : null;

  let band: RulingBand;
  if (majority) band = majority;
  // No side reached half: the side that blocks carries it. Hold and no level goes
  // to hold, because a wait can be undone and a move cannot.
  else if (blocking > counts.yes) band = counts.hold >= counts.no ? "hold" : "no";
  else band = "hold";

  const tieBreak = majority === null;

  let bottomLine: string;
  if (band === "yes") {
    bottomLine = `Yes: ${counts.yes} of the ${valid} methods favour it, which is more than half, so the answer is go.`;
  } else if (band === "no" && majority) {
    bottomLine = `No: ${counts.no} of the ${valid} methods are against, which is more than half, so the answer is no.`;
  } else if (band === "no") {
    bottomLine = `No: no side had half of the ${valid}, and the ${counts.no} against outnumber the ${counts.hold} holding, so the answer is against.`;
  } else if (majority) {
    bottomLine = `Hold: ${counts.hold} of the ${valid} methods say wait, which is more than half, so nothing moves yet.`;
  } else if (blocking > counts.yes) {
    bottomLine = `Hold: no side had half of the ${valid}, and the ${blocking} methods that block outnumber the ${counts.yes} that favour it, so this waits.`;
  } else {
    bottomLine = `Hold: the ${counts.yes} that favour it and the ${blocking} that block are level at half of ${valid}, so the tie goes to waiting.`;
  }

  let deciding: string;
  if (band === "yes") deciding = `Yes carries it: ${nameList(sides.yes)}.`;
  else if (band === "no" && counts.hold) deciding = `No carries it: ${nameList(sides.no)}, ahead of ${counts.hold} holding.`;
  else if (band === "no") deciding = `No carries it: ${nameList(sides.no)}.`;
  else if (tieBreak) deciding = `Hold and no carry it: ${nameList([...sides.hold, ...sides.no])}.`;
  else deciding = `Hold carries it: ${nameList(sides.hold)}.`;

  const ruleLine = tieBreak
    ? `Tie-break: a side needs ${threshold} of ${valid} to rule alone. Without that the side that blocks carries it${
        counts.hold === counts.no && band === "hold" ? ", and hold and no level go to hold, because waiting can be undone" : ""
      }.`
    : null;

  return {
    band,
    pill: PILL[band],
    kicker: tieBreak ? "Split field" : "Clear majority",
    counts,
    valid,
    total,
    threshold,
    tieBreak,
    ruleLine,
    bottomLine,
    thisWeek: topicCopy(topicId, LEAN[band]).step,
    defer: DEFER[band],
    deciding,
    sides,
  };
}

// --- One distinct line per method -------------------------------------------

/** What the row needs from a reading: the four lines a method could be summarised by. */
export interface LineSource {
  key: string;
  label: string;
  pill: string;
  headline?: string | null;
  when?: string | null;
  basis?: string | null;
  takeaway?: string | null;
  answer?: string | null;
}

const STOP = new Set(
  "the and for with that this your you its from into over are was but not has have one out yet still than then them they what when which will would can may all any his her him she our their there here about after before because being been does did doing just like more most only same some such very were also off onto who whom whose".split(
    " "
  )
);

function contentWords(text: string): Set<string> {
  const words = text.toLowerCase().replace(/[^a-z0-9\s]+/g, " ").split(/\s+/).filter(Boolean);
  const set = new Set<string>();
  for (const word of words) if (word.length > 2 && !STOP.has(word)) set.add(word);
  return set;
}

/**
 * Whether two lines say the same thing.
 *
 * Exact equality is not enough on this screen: the chart methods describe the same
 * house, the same ruler and the same sign, so "Moon sets the pace" and "Moon holds
 * the period" are the same sentence to a reader even though not one is a copy of
 * the other. Three shared content words and most of the shorter line is the point
 * where they read as a repeat.
 */
function sameThing(a: string, b: string): boolean {
  const left = contentWords(a);
  const right = contentWords(b);
  if (!left.size || !right.size) return a.toLowerCase().trim() === b.toLowerCase().trim();
  let shared = 0;
  left.forEach((word) => {
    if (right.has(word)) shared += 1;
  });
  const union = left.size + right.size - shared;
  return shared / union >= 0.5 || (shared >= 3 && shared / Math.min(left.size, right.size) >= 0.6);
}

function clamp(text: string, max = 160): string {
  const line = text.replace(/\s+/g, " ").trim();
  if (line.length <= max) return line;
  const cut = line.slice(0, max);
  const space = cut.lastIndexOf(" ");
  return `${cut.slice(0, space > 60 ? space : max).replace(/[,;:.\s-]+$/, "")}\u2026`;
}

function firstSentence(text: string): string {
  const line = text.trim();
  const match = line.match(/^.*?[.!?](?=\s|$)/);
  return (match ? match[0] : line).trim();
}

/**
 * One line per method, no two the same.
 *
 * The headline is the method's own one-sentence answer and is used where it is
 * still new. When a later method answers in the same words, the row falls through
 * to what that method adds: the timing it computed, then the factor behind its
 * lean, then the first line of its takeaway or its technical answer. The last
 * resort names the method's own badge, so no row is ever blank.
 */
export function distinctLines(sources: LineSource[]): Record<string, string> {
  const used: string[] = [];
  const lines: Record<string, string> = {};
  for (const source of sources) {
    const candidates = [
      source.headline,
      source.when,
      source.basis,
      firstSentence(source.takeaway ?? ""),
      firstSentence(source.answer ?? ""),
      `${source.label} says ${source.pill.toLowerCase()}.`,
    ]
      .map((candidate) => clamp(candidate ?? ""))
      .filter(Boolean);
    const line = candidates.find((candidate) => !used.some((seen) => sameThing(seen, candidate)));
    const chosen = line ?? candidates[0] ?? `${source.label} answered.`;
    used.push(chosen);
    lines[source.key] = chosen;
  }
  return lines;
}
