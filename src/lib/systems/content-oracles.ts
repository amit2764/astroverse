import crypto from "node:crypto";
import type { Topic } from "./readings";
import type { ReadingSection } from "./lore";
import { composeVerdict, type Lean } from "./verdict";

// --- I Ching -----------------------------------------------------------------

const TRIGRAMS = ["Heaven", "Thunder", "Water", "Mountain", "Earth", "Wind", "Fire", "Lake"] as const;
/** Bottom-to-top line bits (1 = yang) for each trigram, in TRIGRAMS order. */
const TRIGRAM_BITS = ["111", "100", "010", "001", "000", "110", "101", "011"];

/** King Wen number for [lower][upper], in TRIGRAMS order. */
const KING_WEN = [
  [1, 34, 5, 26, 11, 9, 14, 43],
  [25, 51, 3, 27, 24, 42, 21, 17],
  [6, 40, 29, 4, 7, 59, 64, 47],
  [33, 62, 39, 52, 15, 53, 56, 31],
  [12, 16, 8, 23, 2, 20, 35, 45],
  [44, 32, 48, 18, 46, 57, 50, 28],
  [13, 55, 63, 22, 36, 37, 30, 49],
  [10, 54, 60, 41, 19, 61, 38, 58],
];

const HEX: Record<number, [string, string]> = {
  1: ["The Creative", "strong, sustained initiative"], 2: ["The Receptive", "yielding, supporting, following"],
  3: ["Difficulty at the Beginning", "a hard start that needs patience"], 4: ["Youthful Folly", "inexperience, and the need to learn"],
  5: ["Waiting", "patience before the moment arrives"], 6: ["Conflict", "a dispute better settled than won"],
  7: ["The Army", "discipline and organised effort"], 8: ["Holding Together", "alliance and commitment"],
  9: ["Small Taming", "small restraints, gentle progress"], 10: ["Treading", "careful conduct near danger"],
  11: ["Peace", "things flowing together"], 12: ["Standstill", "blockage and withdrawal"],
  13: ["Fellowship", "common cause with others"], 14: ["Great Possession", "abundance held responsibly"],
  15: ["Modesty", "humility that works"], 16: ["Enthusiasm", "momentum and its risks"],
  17: ["Following", "adapting to what is real"], 18: ["Work on the Decayed", "repairing what was neglected"],
  19: ["Approach", "something growing near"], 20: ["Contemplation", "seeing clearly before acting"],
  21: ["Biting Through", "removing an obstacle decisively"], 22: ["Grace", "form and appearance, not substance"],
  23: ["Splitting Apart", "decay, and not pushing against it"], 24: ["Return", "a turning point and a fresh start"],
  25: ["Innocence", "acting without scheming"], 26: ["Great Taming", "restraint that builds power"],
  27: ["Nourishment", "what you feed, and how"], 28: ["Great Excess", "a load near breaking"],
  29: ["The Abyss", "repeated danger, met with sincerity"], 30: ["The Clinging Fire", "clarity that depends on what feeds it"],
  31: ["Influence", "attraction and mutual response"], 32: ["Duration", "what lasts, and why"],
  33: ["Retreat", "a timely withdrawal"], 34: ["Great Power", "strength that needs direction"],
  35: ["Progress", "advancing in the light"], 36: ["Darkening of the Light", "hiding your light to get through"],
  37: ["The Family", "roles and order at home"], 38: ["Opposition", "differences that can still cooperate"],
  39: ["Obstruction", "a blocked road, so turn inward"], 40: ["Deliverance", "release from tension"],
  41: ["Decrease", "giving up something to gain something"], 42: ["Increase", "benefit that should be used well"],
  43: ["Breakthrough", "a resolute but honest push"], 44: ["Coming to Meet", "an unexpected encounter, with caution"],
  45: ["Gathering", "people coming together"], 46: ["Pushing Upward", "steady, effortful rise"],
  47: ["Oppression", "exhaustion, and keeping your word"], 48: ["The Well", "a resource everyone depends on"],
  49: ["Revolution", "change whose time has come"], 50: ["The Cauldron", "transformation through a worthy vessel"],
  51: ["The Arousing", "a shock that clears things"], 52: ["Keeping Still", "stopping at the right time"],
  53: ["Gradual Progress", "slow development, like a marriage"], 54: ["The Marrying Maiden", "a subordinate position, to be handled with care"],
  55: ["Abundance", "a peak that will not last"], 56: ["The Wanderer", "being a stranger, and keeping humble"],
  57: ["The Gentle", "persistent, penetrating influence"], 58: ["The Joyous", "open exchange and shared pleasure"],
  59: ["Dispersion", "dissolving what has hardened"], 60: ["Limitation", "boundaries that serve you"],
  61: ["Inner Truth", "sincerity moving others"], 62: ["Small Excess", "small things done well, not large ones"],
  63: ["After Completion", "success that needs watching"], 64: ["Before Completion", "almost there, so do not rush"],
};

export type CastMethod = "coins" | "yarrow";

export interface Cast {
  lines: number[]; // six values, 6, 7, 8 or 9, bottom to top
  primary: number;
  relating: number | null;
  changing: number[];
  /** Which procedure produced the lines, so the reading can say which one it used. */
  method: CastMethod;
}

/**
 * The Judgment of each hexagram, condensed to one line, and the course of action
 * it advises. `act` is the text telling you to move, `wait` that the time is not
 * yet, and `adapt` that the approach rather than the timing has to change. This is
 * the classical judgment (Legge and Wilhelm read together), not a paraphrase of the
 * app's own devising.
 */
export const HEX_JUDGMENT: Record<number, { text: string; call: "act" | "wait" | "adapt" }> = {
  1: { text: "Sublime success. Persist in what is right and the matter carries.", call: "act" },
  2: { text: "Success comes by following, not by leading. Take the position of the earth.", call: "adapt" },
  3: { text: "A hard beginning. Do not press on alone; appoint helpers and wait.", call: "wait" },
  4: { text: "Inexperience asking the way. Sincerity in the student, and no forcing of the teacher.", call: "wait" },
  5: { text: "Waiting. Sincerity brings light; the moment has its own hour.", call: "wait" },
  6: { text: "Conflict. Stop midway and settle it; pushing to the end costs more than it wins.", call: "adapt" },
  7: { text: "The army. Discipline and a proper leader bring good fortune.", call: "act" },
  8: { text: "Holding together. Ask again whether the alliance is right, then commit.", call: "act" },
  9: { text: "Small restraints. Dense clouds, no rain yet: the small step is the one that works.", call: "wait" },
  10: { text: "Treading carefully near danger. Conduct carries you past it.", call: "act" },
  11: { text: "Peace. The small departs and the great arrives.", call: "act" },
  12: { text: "Standstill. The great departs and the small arrives; hold still rather than push.", call: "wait" },
  13: { text: "Fellowship in the open. Success in crossing the great water.", call: "act" },
  14: { text: "Great possession. Supreme success, held with modesty and justice.", call: "act" },
  15: { text: "Modesty. Success; the quiet course carries it through.", call: "act" },
  16: { text: "Enthusiasm. It is favourable to set helpers in motion.", call: "act" },
  17: { text: "Following. Success if what is followed is right.", call: "adapt" },
  18: { text: "Work on what has decayed. Repair first; the new thing comes after.", call: "adapt" },
  19: { text: "Approach. The great is near; move while it is here.", call: "act" },
  20: { text: "Contemplation. Look at the whole before you act.", call: "wait" },
  21: { text: "Biting through. Remove the obstacle decisively.", call: "act" },
  22: { text: "Grace. Success in small matters, not in the great decision.", call: "wait" },
  23: { text: "Splitting apart. Do not act; the decay has to finish on its own.", call: "wait" },
  24: { text: "Return. The turning point has come; go back to the start of the path.", call: "act" },
  25: { text: "Innocence. Act without calculation; a fixed purpose does not help here.", call: "adapt" },
  26: { text: "Great taming. Store power; perseverance brings good fortune.", call: "wait" },
  27: { text: "Nourishment. Watch what you feed, in food and in words.", call: "adapt" },
  28: { text: "Great excess. The ridgepole sags: act boldly, then let it go.", call: "act" },
  29: { text: "The abyss, repeated. Sincerity carries you through danger.", call: "adapt" },
  30: { text: "The clinging fire. Perseverance brings success; tend what feeds the light.", call: "act" },
  31: { text: "Influence. Mutual response; the courtship succeeds.", call: "act" },
  32: { text: "Duration. Persevere on the course already set; no blame.", call: "act" },
  33: { text: "Retreat. A timely withdrawal succeeds; a late one does not.", call: "wait" },
  34: { text: "Great power. Persevere, and do not use force without right.", call: "act" },
  35: { text: "Progress. Advance in the light; the way is open.", call: "act" },
  36: { text: "Darkening of the light. Keep your own light hidden and endure.", call: "wait" },
  37: { text: "The family. Roles and order at home; words carry weight.", call: "act" },
  38: { text: "Opposition. Success in small matters; differences can still cooperate.", call: "adapt" },
  39: { text: "Obstruction. The road is blocked: turn inward and ask for help.", call: "wait" },
  40: { text: "Deliverance. Tension releases; return to ordinary life quickly.", call: "act" },
  41: { text: "Decrease. Give something up to gain something; sincerity brings fortune.", call: "adapt" },
  42: { text: "Increase. It is favourable to set out; use the gain well.", call: "act" },
  43: { text: "Breakthrough. Make the matter known resolutely and honestly.", call: "act" },
  44: { text: "Coming to meet. An unexpected encounter: do not give it power over you.", call: "wait" },
  45: { text: "Gathering. People come together; the offering succeeds.", call: "act" },
  46: { text: "Pushing upward. Seek the one who can help, and rise step by step.", call: "act" },
  47: { text: "Oppression. Keep your word; the help arrives later than you want.", call: "wait" },
  48: { text: "The well. Change the town, not the well; make sure the rope reaches.", call: "adapt" },
  49: { text: "Revolution. Change whose time has come; on your own day you are believed.", call: "act" },
  50: { text: "The cauldron. Transformation through a worthy vessel; supreme fortune.", call: "act" },
  51: { text: "The arousing. A shock clears things; keep the offering steady.", call: "adapt" },
  52: { text: "Keeping still. Stop at the right time; do not act on the impulse.", call: "wait" },
  53: { text: "Gradual progress. Step by step, like a marriage arranged over time.", call: "act" },
  54: { text: "The marrying maiden. A subordinate position; do not act from it.", call: "wait" },
  55: { text: "Abundance. The peak is here; do not mourn that it will pass.", call: "act" },
  56: { text: "The wanderer. Success in small matters; keep humble as a guest.", call: "adapt" },
  57: { text: "The gentle. Quiet, persistent influence; the small succeeds.", call: "act" },
  58: { text: "The joyous. Open exchange; perseverance is favourable.", call: "act" },
  59: { text: "Dispersion. Dissolve what has hardened, then gather again.", call: "act" },
  60: { text: "Limitation. Boundaries that serve you; do not overstep them.", call: "adapt" },
  61: { text: "Inner truth. Sincerity moves what argument cannot.", call: "act" },
  62: { text: "Small excess. Small things done well; do not attempt the great one.", call: "adapt" },
  63: { text: "After completion. Success in small matters; watch, the order can slip.", call: "adapt" },
  64: { text: "Before completion. Almost there: be careful at the end and do not rush.", call: "wait" },
};

const CALL_LEAN: Record<"act" | "wait" | "adapt", Lean> = {
  act: "supportive",
  wait: "challenging",
  adapt: "mixed",
};

/** What each judgment call asks of the reader, in the words the card uses. */
const CALL_PLAIN: Record<"act" | "wait" | "adapt", string> = {
  act: "act while it is fresh",
  wait: "hold until the moment turns",
  adapt: "bend with it rather than push",
};

const CALL_PILL: Record<"act" | "wait" | "adapt", { pill: string }> = {
  act: { pill: "ACT NOW" },
  wait: { pill: "WAIT" },
  adapt: { pill: "ADAPT" },
};

function hexNumber(bits: number[]): number {
  const lower = bits.slice(0, 3).join("");
  const upper = bits.slice(3, 6).join("");
  return KING_WEN[TRIGRAM_BITS.indexOf(lower)][TRIGRAM_BITS.indexOf(upper)];
}

/** The rest of a cast, given its six line values. */
function assemble(lines: number[], method: CastMethod): Cast {
  const primaryBits = lines.map((l) => (l === 7 || l === 9 ? 1 : 0));
  const changing = lines.map((l, i) => (l === 6 || l === 9 ? i + 1 : 0)).filter(Boolean);
  const relatingBits = lines.map((l) => (l === 9 ? 0 : l === 6 ? 1 : l === 7 ? 1 : 0));
  return {
    lines,
    primary: hexNumber(primaryBits),
    relating: changing.length ? hexNumber(relatingBits) : null,
    changing,
    method,
  };
}

/** Three-coin method: three tosses of 2 or 3 sum to 6, 7, 8 or 9, one line each. */
export function castHexagram(rng: () => number = () => crypto.randomInt(0, 2)): Cast {
  const lines = Array.from({ length: 6 }, () => 6 + [0, 0, 0].map(() => rng()).reduce((a, b) => a + b, 0));
  return assemble(lines, "coins");
}

/**
 * The yarrow-stalk method, as the Great Treatise describes it: fifty stalks, one set
 * aside, then three changes. Each change splits the heap, holds one stalk from the
 * right, counts both heaps by fours and sets the remainders aside; what is left after
 * three changes, divided by four, is the line. The split is uniform, which is what
 * gives the classical 1/16, 5/16, 7/16, 3/16 for 6, 7, 8 and 9.
 */
export function castYarrowHexagram(rng: () => number = () => crypto.randomInt(0, 2 ** 30) / 2 ** 30): Cast {
  const lineValue = () => {
    let stalks = 49;
    for (let change = 0; change < 3; change += 1) {
      const left = 1 + Math.floor(rng() * (stalks - 1));
      const right = stalks - left;
      const held = 1;
      const rightAfterHold = right - held;
      // Counting by fours: a heap whose size is a multiple of four leaves four, not
      // zero, and the held stalk is always counted, so the change takes 5 or 9 the
      // first time and 4 or 8 after that.
      const leftRemainder = ((left - 1) % 4) + 1;
      const rightRemainder = rightAfterHold > 0 ? ((rightAfterHold - 1) % 4) + 1 : 4;
      stalks -= held + leftRemainder + rightRemainder;
    }
    return stalks / 4;
  };
  return assemble(Array.from({ length: 6 }, lineValue), "yarrow");
}

export function trigramNames(n: number): [string, string] {
  for (let l = 0; l < 8; l += 1) for (let u = 0; u < 8; u += 1) if (KING_WEN[l][u] === n) return [TRIGRAMS[l], TRIGRAMS[u]];
  return ["?", "?"];
}

export function ichingReading(topic: Topic, cast: Cast = castHexagram()) {
  const [name, meaning] = HEX[cast.primary];
  const [lower, upper] = trigramNames(cast.primary);
  const drawing = cast.lines.map((l) => (l === 7 ? "yang ---" : l === 8 ? "yin - -" : l === 9 ? "yang, changing --o--" : "yin, changing - x -")).reverse();
  const rel = cast.relating ? HEX[cast.relating] : null;

  const sections: ReadingSection[] = [
    {
      title: "The cast",
      body: `Six lines, cast ${cast.method === "yarrow" ? "with yarrow stalks, three changes to a line" : "with three coins to a line"}, bottom to top: ${drawing.join("; ")}. A solid line is yang and a broken line is yin; a line marked as changing is one that is already turning into its opposite.\n\nRead the lower three lines as the situation you are in and the upper three as where it is going.`,
      cites: [
        `Lines bottom to top: ${cast.lines.join(" ")}`,
        cast.method === "yarrow" ? "Method: yarrow stalks, three changes per line" : "Method: three coins per line",
      ],
    },
    {
      title: `Hexagram ${cast.primary}: ${name}`,
      body: `${name}, built from ${lower} below and ${upper} above. Its traditional theme is ${meaning}.\n\nThe judgment: ${HEX_JUDGMENT[cast.primary]?.text ?? "not carried for this hexagram."} That is the line this reading's decision comes from, and it is the classical judgment rather than a reading of the moment.`,
      cites: [
        `Hexagram ${cast.primary}: ${name}`,
        `Lower trigram: ${lower}`,
        `Upper trigram: ${upper}`,
        `Judgment call: ${HEX_JUDGMENT[cast.primary]?.call ?? "unknown"}`,
      ],
    },
    {
      title: cast.changing.length ? `Changing lines: ${cast.changing.join(", ")}` : "No changing lines",
      body: cast.changing.length
        ? `Line${cast.changing.length > 1 ? "s" : ""} ${cast.changing.join(" and ")} came up as old yin or old yang, which means that part of the situation is already in motion. The traditional line texts are not reproduced here, so this reading uses only the fact of the change and where in the hexagram it sits.\n\nLower lines (1 to 3) are the personal and immediate; upper lines (4 to 6) are the wider and later.`
        : `Every line is stable, so the situation is read as it stands, with nothing yet in the process of turning into something else.`,
      cites: [cast.changing.length ? `Changing lines: ${cast.changing.join(", ")}` : "Changing lines: none"],
    },
    {
      title: rel && cast.relating ? `Where it is heading: ${cast.relating}, ${rel[0]}` : "No second hexagram",
      body: rel && cast.relating
        ? `Flipping the changing lines gives hexagram ${cast.relating}, ${rel[0]}, whose theme is ${rel[1]}. The primary hexagram is where you are; this is what it is becoming.`
        : `With no changing lines there is no relating hexagram. The reading is about the present state of the matter only.`,
      cites: [rel && cast.relating ? `Relating hexagram: ${cast.relating} ${rel[0]}` : "Relating hexagram: none"],
    },
    {
      title: "What this cannot answer",
      body: `Only the hexagram names, their trigrams, one-line themes and the judgment are carried here. The Image and the six line texts, which are what a full I Ching reading is made of, are not, so this is a structural reading and not a complete one. It gives no date.`,
      cites: ["Included: cast, hexagram, trigrams, theme, judgment, relating hexagram", "Not included: the Image and the six line texts"],
      limit: true,
    },
  ];

  const call = HEX_JUDGMENT[cast.primary]?.call ?? "adapt";

  return {
    headline: `${cast.primary}. ${name}${rel && cast.relating ? ` → ${cast.relating}. ${rel[0]}` : ""}`,
    summary: `Hexagram ${cast.primary}, ${name} (${lower} under ${upper}), with ${cast.changing.length ? `changing line${cast.changing.length > 1 ? "s" : ""} ${cast.changing.join(", ")}` : "no changing lines"}.`,
    answer: `For ${topic.label.toLowerCase()} the oracle gave ${name}: ${meaning}.${rel && cast.relating ? ` It is turning into ${rel[0]}: ${rel[1]}.` : " Nothing in it is changing yet."}`,
    verdict: composeVerdict({
      topicId: topic.id,
      lean: CALL_LEAN[call],
      confidence: "low",
      window: null,
      watch: rel && cast.relating
        ? `It turns into ${rel[0]}, and that is where the answer is heading.`
        : `Nothing changes yet, so watch whether the situation moves at all.`,
      step: `Follow the course the hexagram names: ${call}.`,
      // Plain meaning first: the two halves are named as what they are, the moving lines are
      // said as the parts already shifting, and the hexagram it becomes is said in words.
      takeaway: `${upper} above, ${lower} below - that pairing is what this reading is made of. ${
        cast.changing.length
          ? `Line${cast.changing.length > 1 ? "s" : ""} ${cast.changing.join(" and ")} ${cast.changing.length > 1 ? "are" : "is"} the part already in motion.`
          : "Nothing in it is moving yet, so it is read as it stands."
      } ${meaning.charAt(0).toUpperCase()}${meaning.slice(1).replace(/\.$/, "")}.${rel && cast.relating ? ` Once those lines turn, the reading becomes ${rel[0]}, which means ${rel[1]}.` : ""}`,
      // The hexagram's English name is already plain, so it leads; the number, the moving
      // lines and the trigrams stay in the summary and the sections. No colon, one clause.
      headline: `${name} leads - ${CALL_PLAIN[call]}.`,
      decision: CALL_PILL[call],
      honesty: "The I Ching answers with a course of action, not a date. Nothing here says when.",
      timingClue: "The I Ching gives a course of action, not a date.",
    }),
    reveals: [
      {
        position: "The cast",
        glyph: `${cast.primary}`,
        name,
        note: cast.changing.length ? `${cast.changing.length} line${cast.changing.length > 1 ? "s" : ""} changing` : "No line changing",
      },
    ],
    evidence: [
      `Lines (bottom to top): ${cast.lines.join(" ")}`,
      `Primary: ${cast.primary} ${name}`,
      ...(rel && cast.relating ? [`Relating: ${cast.relating} ${rel[0]}`] : []),
    ],
    sections,
  };
}

// --- Runes -------------------------------------------------------------------

/**
 * The 24 Elder Futhark runes with their one-line themes, the merkstave reading where
 * the shape allows it, and which way each rune leans when it is asked a yes-or-no
 * question. The lean is a summary of the theme, not a claim the runes make.
 */
/** A rune theme carries a colon of its own ("a thorn: defence and a threshold"); on the face
 * it reads with a comma, so a line never carries two colons or two dash clauses. */
const plainTheme = (theme: string): string => theme.replace(/:\s+/g, ", ");

const RUNES: Array<{ name: string; glyph: string; theme: string; reversible: boolean; reversed: string; lean: Lean }> = [
  { name: "Fehu", glyph: "\u16a0", theme: "wealth, cattle and what you have earned", reversible: true, reversed: "loss or a resource not flowing", lean: "supportive" },
  { name: "Uruz", glyph: "\u16a2", theme: "raw strength and health", reversible: true, reversed: "weakness or missed opportunity", lean: "supportive" },
  { name: "Thurisaz", glyph: "\u16a6", theme: "a thorn: defence and a threshold", reversible: true, reversed: "danger or a bad decision", lean: "challenging" },
  { name: "Ansuz", glyph: "\u16a8", theme: "a message, speech and counsel", reversible: true, reversed: "misunderstanding", lean: "supportive" },
  { name: "Raidho", glyph: "\u16b1", theme: "a journey and the right order of things", reversible: true, reversed: "delay or a broken plan", lean: "supportive" },
  { name: "Kenaz", glyph: "\u16b2", theme: "a torch: knowledge and craft", reversible: true, reversed: "a fire going out", lean: "supportive" },
  { name: "Gebo", glyph: "\u16b7", theme: "a gift and a fair exchange", reversible: false, reversed: "", lean: "supportive" },
  { name: "Wunjo", glyph: "\u16b9", theme: "joy and belonging", reversible: true, reversed: "sorrow or alienation", lean: "supportive" },
  { name: "Hagalaz", glyph: "\u16ba", theme: "hail: disruption you do not control", reversible: false, reversed: "", lean: "challenging" },
  { name: "Nauthiz", glyph: "\u16be", theme: "need and constraint", reversible: true, reversed: "a need ignored", lean: "challenging" },
  { name: "Isa", glyph: "\u16c1", theme: "ice: a standstill", reversible: false, reversed: "", lean: "challenging" },
  { name: "Jera", glyph: "\u16c3", theme: "harvest: results arriving in their season", reversible: false, reversed: "", lean: "supportive" },
  { name: "Eihwaz", glyph: "\u16c7", theme: "the yew: endurance through change", reversible: false, reversed: "", lean: "mixed" },
  { name: "Perthro", glyph: "\u16c8", theme: "chance and what is hidden", reversible: true, reversed: "a secret turning against you", lean: "mixed" },
  { name: "Algiz", glyph: "\u16c9", theme: "protection", reversible: true, reversed: "vulnerability", lean: "supportive" },
  { name: "Sowilo", glyph: "\u16ca", theme: "the sun: success and clarity", reversible: false, reversed: "", lean: "supportive" },
  { name: "Tiwaz", glyph: "\u16cf", theme: "justice and a fight worth winning", reversible: true, reversed: "injustice or lost nerve", lean: "supportive" },
  { name: "Berkano", glyph: "\u16d2", theme: "birth and new growth", reversible: true, reversed: "stalled growth", lean: "supportive" },
  { name: "Ehwaz", glyph: "\u16d6", theme: "partnership and steady progress", reversible: true, reversed: "distrust or restlessness", lean: "supportive" },
  { name: "Mannaz", glyph: "\u16d7", theme: "the self among other people", reversible: true, reversed: "isolation", lean: "mixed" },
  { name: "Laguz", glyph: "\u16da", theme: "water: intuition and flow", reversible: true, reversed: "confusion", lean: "mixed" },
  { name: "Ingwaz", glyph: "\u16dc", theme: "completion and stored energy", reversible: false, reversed: "", lean: "supportive" },
  { name: "Dagaz", glyph: "\u16de", theme: "dawn: a breakthrough", reversible: false, reversed: "", lean: "supportive" },
  { name: "Othala", glyph: "\u16df", theme: "home and inheritance", reversible: true, reversed: "rootlessness or a loss of home", lean: "supportive" },
];

export interface RuneDraw { index: number; reversed: boolean }

export function drawRunes(
  count = 3,
  /** A stored draw passes a seeded generator, so the same state gives the same runes. */
  rng: () => number = () => crypto.randomInt(0, 2 ** 30) / 2 ** 30
): RuneDraw[] {
  const pool = Array.from({ length: 24 }, (_, i) => i);
  const out: RuneDraw[] = [];
  for (let n = 0; n < count; n += 1) {
    const pick = pool.splice(Math.floor(rng() * pool.length) % pool.length, 1)[0];
    out.push({ index: pick, reversed: RUNES[pick].reversible && rng() < 0.5 });
  }
  return out;
}

export function runesReading(topic: Topic, draw: RuneDraw[] = drawRunes()) {
  const stages = ["Past", "Present", "Future"];
  const label = (d: RuneDraw) => `${RUNES[d.index].name}${d.reversed ? " (merkstave)" : ""}`;
  const sections: ReadingSection[] = [
    {
      title: "The draw",
      body: `Three of the 24 Elder Futhark runes, drawn without repeats: ${draw.map(label).join(", ")}. A rune lands merkstave, its inverted reading, only when its shape looks different upside down; the eight symmetrical runes never do.\n\nRead the three as what brought the matter here, what is live in it now, and what is coming toward it.`,
      cites: draw.map((d, i) => `${stages[i]}: ${label(d)} ${RUNES[d.index].glyph}`),
    },
    ...draw.map((d, i): ReadingSection => {
      const r = RUNES[d.index];
      return {
        title: `${stages[i]}: ${r.glyph} ${r.name}${d.reversed ? " reversed" : ""}`,
        body: d.reversed
          ? `${r.name} stands for ${r.theme}. Reversed it is read as ${r.reversed}. In the ${stages[i].toLowerCase()} position for ${topic.label.toLowerCase()}, that is the part of the matter that is blocked or turned inward.`
          : `${r.name} stands for ${r.theme}. In the ${stages[i].toLowerCase()} position for ${topic.label.toLowerCase()}, that is the theme ${i === 0 ? "that brought you here" : i === 1 ? "that is live now" : "that is coming toward you"}.`,
        cites: [`${stages[i]}: ${label(d)}`, `Theme: ${r.theme}`],
      };
    }),
    {
      title: "What this cannot answer",
      body: `Each rune has a one-line theme here, not the full verse tradition, and the divinatory meanings are modern reconstructions: no complete rune-casting practice survives from the period. It gives no date. Treat it as a prompt for thinking about the question.`,
      cites: ["Included: 24 runes, one-line themes, merkstave where it exists", "Not included: rune poems, casting patterns beyond three"],
      limit: true,
    },
  ];
  // Merkstave withholds a rune's force, so a reversed rune counts against the
  // matter whatever it was upright. The three are summed and the sum is the lean.
  const score = draw.reduce((total, d) => {
    const lean = d.reversed ? "challenging" : RUNES[d.index].lean;
    return total + (lean === "supportive" ? 1 : lean === "challenging" ? -1 : 0);
  }, 0);
  return {
    headline: `${RUNES[draw[1].index].glyph} ${label(draw[1])} at the centre`,
    summary: `Three runes for ${topic.label.toLowerCase()}: ${draw.map(label).join(", ")}.`,
    answer: `Past ${label(draw[0])}, present ${label(draw[1])}, future ${label(draw[2])}. The present rune says the matter is about ${RUNES[draw[1].index].theme}${draw[1].reversed ? `, blocked as ${RUNES[draw[1].index].reversed}` : ""}.`,
    verdict: composeVerdict({
      topicId: topic.id,
      lean: score >= 2 ? "supportive" : score <= -2 ? "challenging" : "mixed",
      confidence: "low",
      window: null,
      // The name alone here: the clause after it already says how the draw landed, and the
      // card's own face carries the orientation. "Algiz (merkstave) at the centre, 1 of 3
      // merkstave" said the same word twice inside one sentence, so the parenthetical goes.
      // Plain words instead of the merkstave count: a merkstave rune is one that landed
      // upside down, and what a reader needs is whether any of them works against them.
      headline: `${RUNES[draw[1].index].name} at the centre - ${(() => {
        const turned = draw.filter((d) => d.reversed).length;
        return turned === 0
          ? "nothing works against you"
          : turned === 1
            ? "one rune against you"
            : turned === 2
              ? "two runes against you"
              : "all three against you";
      })()}.`,
      watch: `${RUNES[draw[2].index].name} is the rune ahead - ${plainTheme(RUNES[draw[2].index].theme)}.`,
      step: `Act on the centre rune first - ${plainTheme(RUNES[draw[1].index].theme)}.`,
      // Plain: the two flanking runes by name and which way up they landed, then the theme.
      takeaway: `${RUNES[draw[0].index].name} is behind it and ${RUNES[draw[2].index].name} ahead of it${draw[0].reversed || draw[2].reversed ? `, and ${draw[0].reversed && draw[2].reversed ? "both landed upside down" : `${draw[0].reversed ? RUNES[draw[0].index].name : RUNES[draw[2].index].name} landed upside down`}` : ""}. The middle rune makes this about ${plainTheme(RUNES[draw[1].index].theme)}.`,
      honesty: "A rune cast gives no date, and the meanings used here are modern reconstructions rather than a surviving practice.",
      timingClue: "A rune cast gives no date; the runes speak to what to do.",
    }),
    reveals: draw.map((d, i) => ({
      position: stages[i],
      glyph: RUNES[d.index].glyph,
      name: RUNES[d.index].name,
      note: d.reversed ? "Merkstave" : "Upright",
    })),
    evidence: draw.map((d, i) => `${stages[i]}: ${label(d)}`).concat("Draw: three runes without repeats"),
    sections,
  };
}
