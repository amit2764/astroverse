/**
 * The sentence a card carries, written for the Moon's sign.
 *
 * Every card names the Moon, so the line under it has to be about that Moon: a reader who
 * sees two cards from this app should never read the same sentence twice. Each line is one
 * plain sentence about how the Moon behaves in that sign, no prediction and no promise.
 *
 * The card breaks and justifies this sentence itself, in the face it is actually drawn in,
 * because a break measured in one typeface overflows in another.
 */
const MOON_LINES: Record<string, string> = {
  Aries:
    "Feelings arrive at full speed in Aries and leave just as fast. You trust the first flash of a thing more than the second thought you have.",
  Taurus:
    "A Taurus Moon wants the same bed, the same chair, the same people. That steadiness is not stubbornness; it is how you come to rest at all.",
  Gemini:
    "With the Moon in Gemini you talk a feeling into shape. Half of what you understand about it arrives while you are saying it out loud.",
  Cancer:
    "The Moon is at home in Cancer, its own sign. You read a room before anyone speaks in it, and you remember how it felt long after.",
  Leo:
    "A Leo Moon needs to be seen by the few people it has chosen. Warmth given back is what tells you that you are safe in a room full of them.",
  Virgo:
    "In Virgo the Moon settles by fixing something small. Order is not a preference for you; it is the way the whole day finally stops spinning.",
  Libra:
    "A Libra Moon feels steadiest with someone across the table. You would rather hear a hard truth from them than sit in a colder silence.",
  Scorpio:
    "Nothing stays shallow with a Scorpio Moon. You would rather know the whole of a thing than keep only the comfortable half of it.",
  Sagittarius:
    "The Moon in Sagittarius lifts when the horizon widens. A plan with a departure in it is a plan you can feel properly at home inside.",
  Capricorn:
    "A Capricorn Moon carries weight quietly and calls it normal. Rest arrives when the work is done, so you learn to finish early on purpose.",
  Aquarius:
    "With the Moon in Aquarius you step back to feel clearly. Distance is not coldness; it is the only place you can see the shape of a thing.",
  Pisces:
    "The Moon in Pisces takes on the weather of the room. You know what everyone is feeling before they do, and it costs you something.",
};

/** The card sentence for a sign, or nothing when the sign is unknown: an empty card beats a wrong one. */
export function moonLineFor(sign: string | null | undefined): string | null {
  if (!sign) return null;
  const key = sign.trim().toLowerCase();
  const found = Object.keys(MOON_LINES).find((name) => name.toLowerCase() === key);
  return found ? MOON_LINES[found] : null;
}
