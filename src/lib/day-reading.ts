import type { Panchang } from "@/lib/astrology/panchang";
import { NAKSHATRAS } from "@/lib/astrology/panchang";

/**
 * The day, written for one person.
 *
 * Nothing here is a fixed line with a date pasted on. The headline comes from where today's
 * Moon falls from the reader's own Moon (the gochara house, twelve of them) crossed with the
 * Moon's phase (building or settling). The sentence under it names the three things that were
 * actually computed: the nakshatra the Moon is in today, how far that is from the reader's
 * natal Moon, and the tithi. The action line comes from the nakshatra's own temperament
 * crossed with the phase. Two readers on the same day get different cards, and the same
 * reader gets a different card tomorrow.
 */

export interface DayReading {
  eyebrow: string;
  headline: string;
  why: string;
  action: string;
}

/** The twelve houses counted from the natal Moon, in the two phases. */
const HEADLINE: Record<number, { building: string; settling: string }> = {
  1: { building: "A day that starts with you", settling: "A day to notice what you need" },
  2: { building: "Money and words want attention", settling: "A day to settle what you owe" },
  3: { building: "Talk, write, get it said", settling: "A day to clear the errands you keep" },
  4: { building: "Make home the centre of today", settling: "A day to be at home, not out" },
  5: { building: "Make the thing only you would make", settling: "A day to think it through properly" },
  6: { building: "Clear the work in front of you", settling: "A day to catch up, not to start" },
  7: { building: "It happens with other people today", settling: "A day to mend one relationship" },
  8: { building: "Go one level deeper than usual", settling: "A day to let something go" },
  9: { building: "Widen the view and learn something", settling: "A day to read, not to decide" },
  10: { building: "Be seen doing the work", settling: "A day to carry the responsibility" },
  11: { building: "The people around you carry today", settling: "A day to ask for what you are owed" },
  12: { building: "Protect one quiet hour", settling: "A day to rest and spend nothing" },
};

/**
 * Nakshatras by temperament. The classical grouping, used here only to choose what kind of
 * action the day suits: a fixed star finishes, a movable one changes, a sharp one cuts.
 */
const FIXED = new Set(["Rohini", "Uttara Phalguni", "Uttara Ashadha", "Uttara Bhadrapada"]);
const MOVABLE = new Set(["Punarvasu", "Swati", "Shravana", "Dhanishta"]);
const FIERCE = new Set(["Bharani", "Magha", "Purva Phalguni", "Purva Ashadha", "Purva Bhadrapada"]);
const SOFT = new Set(["Mrigashira", "Chitra", "Anuradha", "Revati"]);
const SHARP = new Set(["Ardra", "Ashlesha", "Jyeshtha", "Mula"]);

const ACTION: Record<string, { building: string; settling: string }> = {
  fixed: {
    building: "Finish one thing properly. Do not add a second.",
    settling: "Hold what you already have and tidy its edges.",
  },
  movable: {
    building: "Say yes to the change of plan.",
    settling: "Move one thing forward an inch, then stop.",
  },
  fierce: {
    building: "Have the hard conversation early.",
    settling: "Do not pick the fight you can postpone.",
  },
  soft: {
    building: "Make or mend something with your hands.",
    settling: "Repair one small thing you keep avoiding.",
  },
  sharp: {
    building: "Cut the thing you have been circling.",
    settling: "Clear out one drawer, one list, one habit.",
  },
  light: {
    building: "Start small and keep it light.",
    settling: "Learn one thing and let that be enough.",
  },
};

function temperament(nakshatra: string): keyof typeof ACTION {
  if (FIXED.has(nakshatra)) return "fixed";
  if (MOVABLE.has(nakshatra)) return "movable";
  if (FIERCE.has(nakshatra)) return "fierce";
  if (SOFT.has(nakshatra)) return "soft";
  if (SHARP.has(nakshatra)) return "sharp";
  return "light";
}

/** Where the Moon is today, from the nakshatra and pada the panchang gives: each nakshatra
 *  is 13°20' and each pada a quarter of that, so the middle of the pada is close enough to
 *  put the Moon in the right sign for a whole-sign count. */
function transitMoonLongitude(panchang: Panchang): number {
  const span = 360 / 27;
  const pada = Math.min(4, Math.max(1, panchang.nakshatra.pada));
  return panchang.nakshatra.index * span + (pada - 0.5) * (span / 4);
}

export function dayReading(
  natalMoonLongitude: number,
  panchang: Panchang,
  at: Date
): DayReading {
  const natalSign = Math.floor((((natalMoonLongitude % 360) + 360) % 360) / 30);
  const transitSign = Math.floor(transitMoonLongitude(panchang) / 30) % 12;
  const house = ((transitSign - natalSign + 12) % 12) + 1;

  const building = panchang.tithi.paksha === "Shukla";
  const phase = building ? "building" : "settling";

  const eyebrow = at
    .toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "Asia/Kolkata",
    })
    .toUpperCase();

  const nakshatra = NAKSHATRAS[panchang.nakshatra.index] ?? panchang.nakshatra.name;
  const tithi = `${building ? "waxing" : "waning"} ${panchang.tithi.name}`;
  const away = `${house} ${house === 1 ? "house" : "houses"}`;
  const why = `The Moon is in ${nakshatra}, ${away} from your own, on a ${tithi}.`;

  return {
    eyebrow,
    headline: HEADLINE[house][phase],
    why,
    action: ACTION[temperament(nakshatra)][phase],
  };
}
