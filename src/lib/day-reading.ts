import type { Panchang } from "@/lib/astrology/panchang";
import { NAKSHATRAS } from "@/lib/astrology/panchang";

/**
 * The day, written for one person.
 *
 * Nothing here is a fixed line with a date pasted on. The house is where today's Moon falls
 * counted from the reader's own Moon (the gochara house, twelve of them); the phase is
 * whether the Moon is building or settling. That pair chooses a headline, one thing the day
 * is good for, and one thing to avoid. The sentence under them names the three facts that
 * were actually computed: the nakshatra the Moon is in today, how many houses that is from
 * the reader's natal Moon, and the tithi.
 *
 * Every line is a thing a person could do or not do before the day ends. No moods: a reader
 * who gets "protect a quiet hour" has been told nothing they can act on.
 */

export interface DayReading {
  eyebrow: string;
  headline: string;
  why: string;
  good: string;
  avoid: string;
}

interface DayCopy {
  headline: string;
  good: string;
  avoid: string;
}

/** The twelve houses counted from the natal Moon, in the two phases. */
const COPY: Record<number, { building: DayCopy; settling: DayCopy }> = {
  1: {
    building: {
      headline: "Start the thing that is yours",
      good: "A good day to begin something of your own.",
      avoid: "Do not take on anyone else's errand today.",
    },
    settling: {
      headline: "Finish what is nearly done",
      good: "A good day to close out the work that is almost finished.",
      avoid: "Do not begin anything new after the afternoon.",
    },
  },
  2: {
    building: {
      headline: "Ask for the money you are owed",
      good: "A good day to ask for a payment, a raise, or a favour in kind.",
      avoid: "Do not lend money today.",
    },
    settling: {
      headline: "Pay what you owe",
      good: "A good day to clear a bill and close the account.",
      avoid: "Do not spend on anything you cannot name.",
    },
  },
  3: {
    building: {
      headline: "Make the call you have been putting off",
      good: "A good day to send the message and make the short trip.",
      avoid: "Do not send anything you would not say out loud.",
    },
    settling: {
      headline: "Answer what has been waiting",
      good: "A good day to clear the replies you owe people.",
      avoid: "Avoid a long journey today if it can wait.",
    },
  },
  4: {
    building: {
      headline: "Fix the house first",
      good: "A good day to repair something at home, or to buy what the house needs.",
      avoid: "Do not start an argument about the past today.",
    },
    settling: {
      headline: "Be home before dark",
      good: "A good day to stop early and sleep properly.",
      avoid: "Do not make a decision about the house today.",
    },
  },
  5: {
    building: {
      headline: "Show the work you have made",
      good: "A good day to put your work in front of someone who can help it.",
      avoid: "Do not put money on a guess today.",
    },
    settling: {
      headline: "Study, or teach one person",
      good: "A good day to learn the thing properly, or to show one person how.",
      avoid: "Do not start a romance you would keep quiet about.",
    },
  },
  6: {
    building: {
      headline: "Finish the task you keep deferring",
      good: "A good day to do the work you have pushed to tomorrow twice.",
      avoid: "Do not skip the meal or the sleep to get it done.",
    },
    settling: {
      headline: "Settle the debt, see the doctor",
      good: "A good day to pay what you owe and to get the thing checked.",
      avoid: "Do not take on new work today.",
    },
  },
  7: {
    building: {
      headline: "Ask them for what you want",
      good: "A good day to ask a partner or a client for a clear answer.",
      avoid: "Do not sign a contract you have not read twice.",
    },
    settling: {
      headline: "Apologise to one person",
      good: "A good day to mend one relationship, properly and in person.",
      avoid: "Avoid the argument you can walk away from.",
    },
  },
  8: {
    building: {
      headline: "Open what you have left shut",
      good: "A good day to read the letter, the file, the account you have avoided.",
      avoid: "Do not borrow today, whatever the offer.",
    },
    settling: {
      headline: "Clear out what you have kept",
      good: "A good day to let go of something you have carried for years.",
      avoid: "Do not decide anything about someone else's money.",
    },
  },
  9: {
    building: {
      headline: "Book the journey",
      good: "A good day to plan the travel, or to ask someone who knows more than you.",
      avoid: "Do not promise more than you can deliver on the road.",
    },
    settling: {
      headline: "Read it before you commit",
      good: "A good day to read the whole thing before you agree to it.",
      avoid: "Do not take a decision about a job change today.",
    },
  },
  10: {
    building: {
      headline: "Put your name on the work",
      good: "A good day to show the work and say what you did.",
      avoid: "Do not start anything you cannot finish today.",
    },
    settling: {
      headline: "Do the part nobody wants",
      good: "A good day to take the dull job and finish it quietly.",
      avoid: "Do not promise a deadline you have not counted.",
    },
  },
  11: {
    building: {
      headline: "Ask for the introduction",
      good: "A good day to ask for the referral, the introduction, the favour.",
      avoid: "Do not say yes to a plan you will resent by evening.",
    },
    settling: {
      headline: "Collect what is owed to you",
      good: "A good day to ask a friend for the money, once, plainly.",
      avoid: "Do not put money into a plan a friend brings you.",
    },
  },
  12: {
    building: {
      headline: "Spend nothing today",
      good: "A good day to keep the money in the account and the evening quiet.",
      avoid: "Do not make a decision you would have to explain tomorrow.",
    },
    settling: {
      headline: "Sleep before you decide",
      good: "A good day to rest, and to finish nothing at all.",
      avoid: "Avoid travel after dark.",
    },
  },
};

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
  const copy = COPY[house][building ? "building" : "settling"];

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

  return { eyebrow, headline: copy.headline, why, good: copy.good, avoid: copy.avoid };
}
