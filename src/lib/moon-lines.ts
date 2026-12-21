/**
 * The sentence a card carries, written for the Moon's sign and broken into its lines here
 * rather than by the renderer.
 *
 * Every card names the Moon, so the line under it has to be about that Moon: a reader who
 * sees two cards from this app should never read the same sentence twice. Each line is one
 * plain sentence about how the Moon behaves in that sign, no prediction and no promise.
 *
 * The breaks are part of the writing. The card justifies each line to the full column, so a
 * line left to wrap on its own would either end on a single word or open a gap wide enough to
 * see. Every line below was measured at 54px in the card's face: each one is between 728 and
 * 930 pixels of the 940-pixel column, so justification adds between four and ten percent.
 */
export interface MoonCardLine {
  /** The size the headline needs to stay on one line: a long sign name at the full size
   *  wraps, and a wrapped headline runs into the rule under it. Measured in the card's face. */
  headlineSize: number;
  /** The sentence as one string, for anything that needs it unbroken. */
  text: string;
  /** The same sentence, broken where the card should break it. */
  lines: string[];
}

const MOON_LINES: Record<string, MoonCardLine> = {
  Aries: {
    headlineSize: 104,
    text: "Feelings arrive at full speed in Aries and leave just as fast. You trust the first flash of a thing more than the second thought you have.",
    lines: [
      "Feelings arrive at full speed in Aries and leave",
      "just as fast. You trust the first flash of a thing",
      "more than the second thought you have.",
    ],
  },
  Taurus: {
    headlineSize: 104,
    text: "A Taurus Moon wants the same bed, the same chair, the same people. That steadiness is not stubbornness; it is how you come to rest at all.",
    lines: [
      "A Taurus Moon wants the same bed, the same",
      "chair, the same people. That steadiness is not",
      "stubbornness; it is how you come to rest at all.",
    ],
  },
  Gemini: {
    headlineSize: 104,
    text: "With the Moon in Gemini you talk a feeling into shape. Half of what you understand about it arrives while you are saying it out loud.",
    lines: [
      "With the Moon in Gemini you talk a feeling",
      "into shape. Half of what you understand about",
      "it arrives while you are saying it out loud.",
    ],
  },
  Cancer: {
    headlineSize: 104,
    text: "The Moon is at home in Cancer, its own sign. You read a room before anyone speaks in it, and you remember how it felt long after.",
    lines: [
      "The Moon is at home in Cancer, its own sign.",
      "You read a room before anyone speaks in it,",
      "and you remember how it felt long after.",
    ],
  },
  Leo: {
    headlineSize: 104,
    text: "A Leo Moon needs to be seen by the few people it has chosen. Warmth given back is what tells you that you are safe in a room full of them.",
    lines: [
      "A Leo Moon needs to be seen by the few people",
      "it has chosen. Warmth given back is what tells",
      "you that you are safe in a room full of them.",
    ],
  },
  Virgo: {
    headlineSize: 104,
    text: "In Virgo the Moon settles by fixing something small. Order is not a preference for you; it is the way the whole day finally stops spinning.",
    lines: [
      "In Virgo the Moon settles by fixing something",
      "small. Order is not a preference for you; it is",
      "the way the whole day finally stops spinning.",
    ],
  },
  Libra: {
    headlineSize: 104,
    text: "A Libra Moon feels steadiest with someone across the table. You would rather hear a hard truth from them than sit in a colder silence.",
    lines: [
      "A Libra Moon feels steadiest with someone",
      "across the table. You would rather hear a hard",
      "truth from them than sit in a colder silence.",
    ],
  },
  Scorpio: {
    headlineSize: 104,
    text: "Nothing stays shallow with a Scorpio Moon. You would rather know the whole of a thing than keep only the comfortable half of it.",
    lines: [
      "Nothing stays shallow with a Scorpio Moon.",
      "You would rather know the whole of a thing",
      "than keep only the comfortable half of it.",
    ],
  },
  Sagittarius: {
    headlineSize: 91,
    text: "The Moon in Sagittarius lifts when the horizon widens. A plan with a departure in it is a plan you can feel properly at home inside.",
    lines: [
      "The Moon in Sagittarius lifts when the horizon",
      "widens. A plan with a departure in it is a plan",
      "you can feel properly at home inside.",
    ],
  },
  Capricorn: {
    headlineSize: 93,
    text: "A Capricorn Moon carries weight quietly and calls it normal. Rest arrives when the work is done, so you learn to finish early on purpose.",
    lines: [
      "A Capricorn Moon carries weight quietly and",
      "calls it normal. Rest arrives when the work is",
      "done, so you learn to finish early on purpose.",
    ],
  },
  Aquarius: {
    headlineSize: 96,
    text: "With the Moon in Aquarius you step back to feel clearly. Distance is not coldness; it is the only place you can see the shape of a thing.",
    lines: [
      "With the Moon in Aquarius you step back to",
      "feel clearly. Distance is not coldness; it is the",
      "only place you can see the shape of a thing.",
    ],
  },
  Pisces: {
    headlineSize: 104,
    text: "The Moon in Pisces takes on the weather of the room. You know what everyone is feeling before they do, and it costs you something.",
    lines: [
      "The Moon in Pisces takes on the weather of",
      "the room. You know what everyone is feeling",
      "before they do, and it costs you something.",
    ],
  },
};

/** The card line for a sign, or nothing when the sign is unknown: an empty card beats a wrong one. */
export function moonCardFor(sign: string | null | undefined): MoonCardLine | null {
  if (!sign) return null;
  const key = sign.trim().toLowerCase();
  const found = Object.keys(MOON_LINES).find((name) => name.toLowerCase() === key);
  return found ? MOON_LINES[found] : null;
}
