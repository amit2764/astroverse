import crypto from "node:crypto";
import type { Topic } from "./readings";
import type { ReadingSection } from "./lore";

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

export interface Cast {
  lines: number[]; // six values, 6, 7, 8 or 9, bottom to top
  primary: number;
  relating: number | null;
  changing: number[];
}

function hexNumber(bits: number[]): number {
  const lower = bits.slice(0, 3).join("");
  const upper = bits.slice(3, 6).join("");
  return KING_WEN[TRIGRAM_BITS.indexOf(lower)][TRIGRAM_BITS.indexOf(upper)];
}

/** Three-coin method: three tosses of 2 or 3 sum to 6, 7, 8 or 9, one line each. */
export function castHexagram(rng: () => number = () => crypto.randomInt(0, 2)): Cast {
  const lines = Array.from({ length: 6 }, () => 6 + [0, 0, 0].map(() => rng()).reduce((a, b) => a + b, 0));
  const primaryBits = lines.map((l) => (l === 7 || l === 9 ? 1 : 0));
  const changing = lines.map((l, i) => (l === 6 || l === 9 ? i + 1 : 0)).filter(Boolean);
  const relatingBits = lines.map((l) => (l === 9 ? 0 : l === 6 ? 1 : l === 7 ? 1 : 0));
  return {
    lines,
    primary: hexNumber(primaryBits),
    relating: changing.length ? hexNumber(relatingBits) : null,
    changing,
  };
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
      body: `Six lines were cast on the server with the three-coin method, each line from three coin tosses of a cryptographic random source: 6 is old yin, 7 young yang, 8 young yin and 9 old yang. Read from the top, the lines are ${drawing.join("; ")}.\n\nThis is a real random cast, so asking the same question again gives a different hexagram, and that is how the oracle works.`,
      cites: [`Lines bottom to top: ${cast.lines.join(" ")}`, "Method: three coins per line, crypto.randomInt"],
    },
    {
      title: `Hexagram ${cast.primary}: ${name}`,
      body: `The answer to ${topic.label.toLowerCase()} is hexagram ${cast.primary}, ${name}, built from ${lower} below and ${upper} above. Its traditional theme is ${meaning}.\n\nThe lower trigram is the situation you are in, and the upper is where it is heading. Read ${name} as a description of the moment, not as a yes or a no.`,
      cites: [`Hexagram ${cast.primary}: ${name}`, `Lower trigram: ${lower}`, `Upper trigram: ${upper}`],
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
      body: `Only the hexagram names, their trigrams and one-line themes are included. The Judgment, the Image and the six line texts, which are what a full I Ching reading is made of, are not reproduced, so this is a structural reading and not a complete one. It gives no yes or no and no dates.`,
      cites: ["Included: cast, hexagram, trigrams, one-line theme, relating hexagram", "Not included: Judgment, Image, line texts"],
      limit: true,
    },
  ];

  return {
    headline: `${cast.primary}. ${name}${rel && cast.relating ? ` → ${cast.relating}. ${rel[0]}` : ""}`,
    summary: `Hexagram ${cast.primary}, ${name} (${lower} under ${upper}), with ${cast.changing.length ? `changing line${cast.changing.length > 1 ? "s" : ""} ${cast.changing.join(", ")}` : "no changing lines"}.`,
    answer: `For ${topic.label.toLowerCase()} the oracle gave ${name}: ${meaning}.${rel && cast.relating ? ` It is turning into ${rel[0]}: ${rel[1]}.` : " Nothing in it is changing yet."}`,
    evidence: [
      `Lines (bottom to top): ${cast.lines.join(" ")}`,
      `Primary: ${cast.primary} ${name}`,
      ...(rel && cast.relating ? [`Relating: ${cast.relating} ${rel[0]}`] : []),
    ],
    sections,
  };
}

// --- Runes -------------------------------------------------------------------

const RUNES: Array<{ name: string; glyph: string; theme: string; reversible: boolean; reversed: string }> = [
  { name: "Fehu", glyph: "ᚠ", theme: "wealth, cattle and what you have earned", reversible: true, reversed: "loss or a resource not flowing" },
  { name: "Uruz", glyph: "ᚢ", theme: "raw strength and health", reversible: true, reversed: "weakness or missed opportunity" },
  { name: "Thurisaz", glyph: "ᚦ", theme: "a thorn: defence and a threshold", reversible: true, reversed: "danger or a bad decision" },
  { name: "Ansuz", glyph: "ᚨ", theme: "a message, speech and counsel", reversible: true, reversed: "misunderstanding" },
  { name: "Raidho", glyph: "ᚱ", theme: "a journey and the right order of things", reversible: true, reversed: "delay or a broken plan" },
  { name: "Kenaz", glyph: "ᚲ", theme: "a torch: knowledge and craft", reversible: true, reversed: "a fire going out" },
  { name: "Gebo", glyph: "ᚷ", theme: "a gift and a fair exchange", reversible: false, reversed: "" },
  { name: "Wunjo", glyph: "ᚹ", theme: "joy and belonging", reversible: true, reversed: "sorrow or alienation" },
  { name: "Hagalaz", glyph: "ᚺ", theme: "hail: disruption you do not control", reversible: false, reversed: "" },
  { name: "Nauthiz", glyph: "ᚾ", theme: "need and constraint", reversible: true, reversed: "a need ignored" },
  { name: "Isa", glyph: "ᛁ", theme: "ice: a standstill", reversible: false, reversed: "" },
  { name: "Jera", glyph: "ᛃ", theme: "harvest: results arriving in their season", reversible: false, reversed: "" },
  { name: "Eihwaz", glyph: "ᛇ", theme: "the yew: endurance through change", reversible: false, reversed: "" },
  { name: "Perthro", glyph: "ᛈ", theme: "chance and what is hidden", reversible: true, reversed: "a secret turning against you" },
  { name: "Algiz", glyph: "ᛉ", theme: "protection", reversible: true, reversed: "vulnerability" },
  { name: "Sowilo", glyph: "ᛊ", theme: "the sun: success and clarity", reversible: false, reversed: "" },
  { name: "Tiwaz", glyph: "ᛏ", theme: "justice and a fight worth winning", reversible: true, reversed: "injustice or lost nerve" },
  { name: "Berkano", glyph: "ᛒ", theme: "birth and new growth", reversible: true, reversed: "stalled growth" },
  { name: "Ehwaz", glyph: "ᛖ", theme: "partnership and steady progress", reversible: true, reversed: "distrust or restlessness" },
  { name: "Mannaz", glyph: "ᛗ", theme: "the self among other people", reversible: true, reversed: "isolation" },
  { name: "Laguz", glyph: "ᛚ", theme: "water: intuition and flow", reversible: true, reversed: "confusion" },
  { name: "Ingwaz", glyph: "ᛜ", theme: "completion and stored energy", reversible: false, reversed: "" },
  { name: "Dagaz", glyph: "ᛞ", theme: "dawn: a breakthrough", reversible: false, reversed: "" },
  { name: "Othala", glyph: "ᛟ", theme: "home and inheritance", reversible: true, reversed: "rootlessness or a loss of home" },
];

export interface RuneDraw { index: number; reversed: boolean }

export function drawRunes(count = 3): RuneDraw[] {
  const pool = Array.from({ length: 24 }, (_, i) => i);
  const out: RuneDraw[] = [];
  for (let n = 0; n < count; n += 1) {
    const pick = pool.splice(crypto.randomInt(0, pool.length), 1)[0];
    out.push({ index: pick, reversed: RUNES[pick].reversible && crypto.randomInt(0, 2) === 1 });
  }
  return out;
}

export function runesReading(topic: Topic, draw: RuneDraw[] = drawRunes()) {
  const stages = ["Past", "Present", "Future"];
  const label = (d: RuneDraw) => `${RUNES[d.index].name}${d.reversed ? " (merkstave)" : ""}`;
  const sections: ReadingSection[] = [
    {
      title: "The draw",
      body: `Three runes of the 24 in the Elder Futhark were drawn without repeats from a cryptographic random source: ${draw.map(label).join(", ")}. A rune can land reversed, called merkstave, only when its shape looks different upside down; the 8 symmetrical runes never do.\n\nThe runes are a divination tradition, not a calculation, and a fresh draw gives different runes.`,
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
      body: `Each rune has a one-line theme here, not the full verse tradition, and the divinatory meanings are modern reconstructions: no complete rune-casting practice survives from the period. It gives no yes or no and no dates. Treat it as a prompt for thinking about the question.`,
      cites: ["Included: 24 runes, one-line themes, merkstave where it exists", "Not included: rune poems, casting patterns beyond three"],
      limit: true,
    },
  ];
  return {
    headline: `${RUNES[draw[1].index].glyph} ${label(draw[1])} at the centre`,
    summary: `Three runes for ${topic.label.toLowerCase()}: ${draw.map(label).join(", ")}.`,
    answer: `Past ${label(draw[0])}, present ${label(draw[1])}, future ${label(draw[2])}. The present rune says the matter is about ${RUNES[draw[1].index].theme}${draw[1].reversed ? `, blocked as ${RUNES[draw[1].index].reversed}` : ""}.`,
    evidence: draw.map((d, i) => `${stages[i]}: ${label(d)}`).concat("Draw made with crypto.randomInt on the server"),
    sections,
  };
}
