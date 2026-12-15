import type { SystemId } from "./readings";

export interface LearnScreen {
  system: SystemId;
  label: string;
  /** What it is, in plain words. */
  what: string[];
  /** How this app calculates it, step by step. */
  method: { step: string; detail: string }[];
  /** What it is genuinely good at. */
  goodAt: string[];
  /** What it cannot do, said plainly. */
  cannot: string[];
  /** The one thing to know before trusting a reading. */
  caution: string;
}

export const LEARN: Record<SystemId, LearnScreen> = {
  western: {
    system: "western",
    label: "Western astrology",
    what: [
      "Western astrology reads a birth moment as a map of the sky: where the Sun, Moon and planets sat, and how those positions divide into twelve areas of life. It works in the tropical zodiac, which is tied to the seasons rather than to the stars behind the Sun.",
      "A reading takes your birth date, time and place, computes the planetary positions for that instant, then reads the parts of the chart that govern your question.",
    ],
    method: [
      { step: "The moment", detail: "Your birth time and place are converted to an exact instant in UTC, using the timezone that was in force at that place on that date." },
      { step: "The positions", detail: "Planetary longitudes come from the astronomy-engine ephemeris, computed for that instant and that latitude and longitude. Nothing is looked up from a table of dates." },
      { step: "The frame", detail: "The ascendant is the degree rising on the eastern horizon. Twelve equal houses are measured from it, 30° each." },
      { step: "The question", detail: "Each question maps to the houses that govern it, for example the seventh for marriage. The sign on that house, its ruler, and the planets placed in it are what get read." },
      { step: "The present", detail: "Today's planetary positions are computed the same way and compared with your birth chart to describe the current period." },
    ],
    goodAt: [
      "Describing temperament and how you handle a specific department of life.",
      "Timing through transits: when a slow planet crosses a sensitive point.",
      "Showing the tension inside a question, rather than only a yes or no.",
    ],
    cannot: [
      "It cannot name a person, a place or a number.",
      "It cannot give a medical, legal or financial answer, and it is not a substitute for one.",
      "Without a birth time it cannot cast houses or an ascendant, so it cannot say which area of life a question belongs to. This app then reads only what a date supports and says so.",
    ],
    caution:
      "A birth time wrong by two hours can move the ascendant a whole sign, which moves every house. If a reading feels like it is describing someone else, check the time before doubting the method.",
  },
  vedic: {
    system: "vedic",
    label: "Vedic astrology",
    what: [
      "Vedic astrology, or Jyotish, reads the same sky in the sidereal zodiac, which is fixed to the stars. Because the two zodiacs have drifted about 24° apart, your Vedic signs usually sit one sign earlier than your Western ones. Both can be right; they are measuring different things.",
      "What makes it distinct is the timing layer. The Moon's position at birth places you inside a 120-year cycle of planetary periods, and that cycle is how Vedic reading answers when something happens.",
    ],
    method: [
      { step: "The sidereal frame", detail: "Tropical longitudes are computed first, then the Lahiri ayanamsa for your birth date is subtracted." },
      { step: "The lagna", detail: "The sidereal ascendant becomes the first house, and the twelve signs from it become the twelve houses, whole sign." },
      { step: "The nakshatra", detail: "The Moon's sidereal longitude is divided into 27 nakshatras of 13°20', and its position inside one gives the pada." },
      { step: "The dasha", detail: "The nakshatra lord starts the Vimshottari sequence. Periods run from that lord forward, in fixed lengths, from your exact birth moment." },
      { step: "The sub-period", detail: "The running mahadasha is divided into nine proportional antardashas, which is the level most day-to-day timing is read at." },
    ],
    goodAt: [
      "Timing, with dates: which period, which sub-period, and when the next one starts.",
      "The emotional grain of a chart through the Moon and its nakshatra.",
      "A second opinion on the same question from a different zodiac, which is useful when the two agree.",
    ],
    cannot: [
      "It cannot fix a birth time. An approximate time gives an approximate lagna and an approximate dasha start.",
      "It cannot predict an event with certainty, and any reading that claims to is selling certainty rather than astrology.",
      "It cannot answer questions about health or money in a way that replaces a doctor or an adviser.",
    ],
    caution:
      "Dasha dates are only as good as the birth time. A four-minute error moves the dasha start by weeks, and an hour can move it by months.",
  },
  tarot: {
    system: "tarot",
    label: "Tarot",
    what: [
      "Tarot is not astronomy. It is a deck of 78 cards, and a spread gives each position a question: what led here, what is true now, what to do. The cards are drawn at random; the reading comes from what lands where.",
      "This app does not pretend the draw is fate. It draws honestly with a cryptographic random source, then reads the cards against your chart so the reading is tied to something specific rather than to a generic card meaning.",
    ],
    method: [
      { step: "The draw", detail: "Three cards are drawn on the server with crypto.randomInt, each upright or reversed with equal chance. The same request twice gives different cards, which is the point." },
      { step: "The positions", detail: "Past, present and guidance. The position decides which question the card is answering." },
      { step: "The suit", detail: "Cups for feeling, wands for drive, swords for thought, pentacles for money and body. The dominant suit says what kind of answer this is." },
      { step: "The anchor", detail: "Each question maps to a planet, and that planet's placement in your chart is used to filter the card meanings so they land on your situation." },
    ],
    goodAt: [
      "Framing a decision you already half understand.",
      "Naming the emotional stake in a situation you have been describing only in practical terms.",
      "Giving you language for what you already suspect.",
    ],
    cannot: [
      "It cannot compute anything from your birth chart. The chart only anchors the interpretation.",
      "It cannot tell you what another person will do.",
      "It cannot give a date with any reliability. The suit timing convention is a tradition, not a calculation.",
    ],
    caution:
      "A random draw is random. If you ask the same question five times you will get five answers, and the one you like best is not more true than the others.",
  },
  numerology: {
    system: "numerology",
    label: "Numerology",
    what: [
      "Numerology reduces dates to single digits and reads the result as a pattern. It needs no birth time and no birthplace, only the date, which makes it the least fragile of the four systems and also the least specific.",
      "This app uses three numbers: the life path from your whole birth date, the personal year from your birth day and month, and a combined number for the matter you asked about.",
    ],
    method: [
      { step: "The life path", detail: "Every digit of your birth date is added, and the total is reduced until one digit remains, keeping 11, 22 and 33." },
      { step: "The personal year", detail: "Your birth day and month are reduced and added to the current year, then reduced again." },
      { step: "The matter number", detail: "Each question carries a number, and that number plus your personal year gives the note for this question this year." },
      { step: "The months", detail: "Personal months are computed from the personal year and the calendar month, which is how the reading gets to timing." },
    ],
    goodAt: [
      "Giving a simple frame to a year, and a rhythm to a long project.",
      "Working when you have only a birth date.",
      "Being checkable: the arithmetic is shown, so you can verify every number yourself.",
    ],
    cannot: [
      "It cannot distinguish two people born on the same date.",
      "It cannot read your name, because it does not have it. Name numerology needs your full name as written at birth, and this app does not ask for it.",
      "It cannot be specific about events. It gives themes and rough timing, nothing more.",
    ],
    caution:
      "Numerology is the easiest system to fake, because the arithmetic looks like evidence. Read it as a frame for thinking, not as a measurement of anything.",
  },
};

export const SYSTEM_LEARN_ORDER: SystemId[] = ["western", "vedic", "tarot", "numerology"];
