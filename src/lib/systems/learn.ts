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

const LEARN_TABLE: Record<string, LearnScreen> = {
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

LEARN_TABLE.chinese = {
  system: "chinese",
  label: "Chinese astrology",
  what: [
    "Chinese astrology reads a moment as four pillars: the year, the month, the day and the hour, each written as a stem and a branch. The animal everyone knows is only the branch of the year pillar; the stem carries the element.",
    "The day stem is treated as the person, the year animal as the outward manner, and the balance of elements across the four pillars as what the person keeps having to borrow from circumstances.",
  ],
  method: [
    { step: "The year", detail: "The sexagenary year is counted from Lichun, around 4 February, not from 1 January." },
    { step: "The month", detail: "The solar month comes from the Sun's longitude, thirty degrees per month, starting at 315° for the Tiger month." },
    { step: "The day", detail: "The day pillar is the sexagenary day count, anchored on the Julian day number for the birth date." },
    { step: "The hour", detail: "The hour branch is a two-hour slot from 23:00, and its stem follows from the day stem." },
  ],
  goodAt: [
    "Describing temperament and the shape of a life in a few clear symbols.",
    "Working from a birth date alone, with the hour pillar as the only part that needs a time.",
  ],
  cannot: [
    "It cannot give the ten-year luck pillars or the useful-god analysis here, so it does not do timing.",
    "It cannot handle a birth near the day boundary without a school decision; this app takes midnight as the change of day.",
  ],
  caution: "The four pillars are a structure, not a forecast. Anything that promises dates from this screen is overreaching.",
};

LEARN_TABLE.kp = {
  system: "kp",
  label: "KP astrology",
  what: [
    "Krishnamurti Paddhati is a modern Indian school built on one idea: a planet's nakshatra lord says what it is working for, and the sub lord of that nakshatra slice says whether it will deliver.",
    "Because every cusp and planet gets a sub lord, KP is unusually willing to answer yes or no, and it is judged on whether those answers hold.",
  ],
  method: [
    { step: "The nakshatra", detail: "The sidereal longitude is placed in one of 27 nakshatras of 13°20'." },
    { step: "The slice", detail: "That nakshatra is divided into nine slices, one per planet, proportional to the Vimshottari years, starting from the nakshatra's own lord." },
    { step: "The sub lord", detail: "The planet owning the slice the longitude falls in is the sub lord." },
    { step: "Ruling planets", detail: "The day lord and the Moon's and ascendant's star and sub lords are listed for the moment of reading." },
  ],
  goodAt: [
    "Decisive yes-or-no questions, which is what the school was built for.",
    "Pinpointing which planet is actually in charge of a house rather than only which sign sits on it.",
  ],
  cannot: [
    "It cannot give fructification dates here: significators and the full ruling-planet method are not computed.",
    "It cannot work without a birth time, because cusps need an ascendant.",
  ],
  caution: "KP's reputation rests on hit rate, not on theory. Judge it on outcomes, and remember this build computes the sub-lord layer only.",
};

LEARN_TABLE.jaimini = {
  system: "jaimini",
  label: "Jaimini astrology",
  what: [
    "Jaimini is a branch of Indian astrology that reads roles instead of houses: the seven planets are ranked by how far each has travelled through its sign, and each rank becomes a karaka, a job in the life.",
    "The highest degree is the Atmakaraka, the soul's planet. The navamsa sign of the Atmakaraka is the karakamsa, read as the inner field the person works in.",
  ],
  method: [
    { step: "Rank", detail: "The seven classical planets are sorted by degrees within their sign, highest first." },
    { step: "Assign", detail: "The ranks become Atmakaraka, Amatyakaraka, Bhratrikaraka, Matrikaraka, Putrakaraka, Gnatikaraka and Darakaraka in that order." },
    { step: "Karakamsa", detail: "The Atmakaraka's longitude is mapped to its navamsa sign." },
  ],
  goodAt: [
    "Answering what a life is for, and who the partner is, without house machinery.",
    "Giving a second, independent read on marriage through the Darakaraka.",
  ],
  cannot: [
    "It cannot give timing here: rashi drishti, argala and the pada charts are not computed.",
    "It cannot rank two planets at exactly the same degree.",
  ],
  caution: "Karakas change with the birth time when degrees are close, so an approximate time makes this reading approximate.",
};

LEARN_TABLE.prashna = {
  system: "prashna",
  label: "Prashna (horary)",
  what: [
    "Prashna is horary astrology: instead of reading a birth chart, it casts a chart for the minute a question is asked and answers that question.",
    "The classical tests are simple: the lord of the house that rules the matter should be well placed, the Moon should be growing, and the Moon itself should be in a supportive house.",
  ],
  method: [
    { step: "The moment", detail: "The chart is cast for now, converted into the local time of the place on the profile." },
    { step: "The house", detail: "The question picks its house, and that house's sign picks its lord." },
    { step: "The three tests", detail: "The lord's house, the Moon's phase and the Moon's house are each scored, and the verdict follows." },
  ],
  goodAt: [
    "Answering a specific question with a yes or a no and a stated confidence.",
    "Being honest about its own weakness: it is only valid for the question asked at that moment.",
  ],
  cannot: [
    "It cannot answer for your current location, because this app only knows the place on your profile.",
    "It cannot give timing: that needs the Moon's future aspects, which are not computed here.",
  ],
  caution: "A horary answer belongs to one question at one moment. Asking again in an hour casts a different chart and may give a different answer.",
};

LEARN_TABLE.iching = {
  system: "iching",
  label: "I Ching",
  what: [
    "The I Ching is a Chinese book of 64 hexagrams, each made of six lines that are either broken (yin) or unbroken (yang). A cast builds one hexagram from the question, and lines that come up as old yin or old yang change into a second hexagram.",
    "It is an oracle, not a forecast: it describes the shape of a situation and where it is turning, and leaves the decision to you.",
  ],
  method: [
    { step: "Six lines", detail: "Each line is three coin tosses from a cryptographic random source, summing to 6, 7, 8 or 9." },
    { step: "The hexagram", detail: "Lines 1 to 3 form the lower trigram and 4 to 6 the upper; the pair is looked up in the King Wen sequence." },
    { step: "Changing lines", detail: "6 and 9 are changing lines. Flipping them gives the relating hexagram." },
  ],
  goodAt: ["Framing a decision by its shape and direction.", "Showing what is already in motion in a situation."],
  cannot: [
    "It cannot give yes or no or dates.",
    "This build does not include the Judgment, Image or line texts, which are the substance of a full reading.",
  ],
  caution: "The cast is random. Ask the same question twice and you get two answers; the oracle expects you to ask once.",
};

LEARN_TABLE.runes = {
  system: "runes",
  label: "Runes",
  what: [
    "The runes are the 24 letters of the Elder Futhark alphabet, used in modern times as a divination set. Each carries a theme, and a draw of three is read as past, present and future.",
    "No complete ancient casting practice survives, so the meanings are modern reconstructions.",
  ],
  method: [
    { step: "The draw", detail: "Three of 24 runes, no repeats, from a cryptographic random source." },
    { step: "Merkstave", detail: "A rune that looks different upside down can land reversed; the 8 symmetrical runes cannot." },
    { step: "The positions", detail: "Past, present and future decide which part of the question each rune speaks to." },
  ],
  goodAt: ["A quick prompt for thinking about a question.", "Naming a theme without claiming a prediction."],
  cannot: ["It cannot give yes or no or dates.", "Its meanings are one-line themes here, not the rune poems."],
  caution: "Treat it as a prompt, not a measurement. A fresh draw gives different runes.",
};

LEARN_TABLE.celtic = {
  system: "celtic",
  label: "Celtic cross",
  what: [
    "The Celtic cross is the best known tarot spread: ten cards, each in a position that asks a different question about the same matter, from what it is now to where it lands.",
    "It gives a fuller picture than a three-card draw because the positions interact: the challenge sits across the present, the outcome sits at the end of the staff.",
  ],
  method: [
    { step: "The deck", detail: "The full 78 cards: 22 major arcana and 56 minor arcana in four suits." },
    { step: "The draw", detail: "Ten distinct cards from a cryptographic random source, each upright or reversed with equal chance." },
    { step: "The positions", detail: "Present, challenge, foundation, recent past, crown, near future, self, surroundings, hopes and fears, outcome." },
    { step: "The pattern", detail: "The count of upright cards, major arcana and suits across all ten is summarised." },
  ],
  goodAt: ["Seeing a situation from several sides at once.", "Showing the gap between what you hope and what you fear."],
  cannot: ["It cannot give dates or name people.", "Minor arcana meanings here are short, composed from rank and suit; they are not full traditional texts."],
  caution: "The outcome card is where things land if nothing changes. It is not a sentence.",
};

LEARN_TABLE.yesno = {
  system: "yesno",
  label: "Yes or no draw",
  what: [
    "One tarot card is drawn and read by a single convention: upright is yes, reversed is no, and a major arcana card says it more strongly.",
    "It is the weakest method here and it says so, which is why its confidence is always low.",
  ],
  method: [
    { step: "The draw", detail: "One card from the 78, random, upright or reversed with equal chance." },
    { step: "The rule", detail: "Upright yes, reversed no." },
  ],
  goodAt: ["Noticing how you react to the answer, which often tells you what you want."],
  cannot: ["It cannot know anything about your question: it is a coin with a card on it.", "It cannot be repeated for a consistent answer."],
  caution: "If the answer surprises you, that is more informative than the answer.",
};

LEARN_TABLE.progressions = {
  system: "progressions",
  label: "Secondary progressions",
  what: [
    "A progressed chart advances your birth chart by a fixed rule rather than by the sky: one day after birth stands for one year of life.",
    "It describes slow change in what a planet means for you, over years rather than weeks.",
  ],
  method: [
    { step: "The rate", detail: "One day of sky time after birth equals one year of life, so age in years becomes that many days." },
    { step: "The chart", detail: "The five visible planets are computed for that date and turned into signs and degrees." },
    { step: "The Moon", detail: "The angle between the progressed Sun and Moon gives the progressed phase, a cycle of about twenty-nine and a half years." },
    { step: "The ingresses", detail: "The next date the progressed Sun or Moon changes sign is found by bisection." },
  ],
  goodAt: ["Showing that a planet has changed sign, which the Sun does about every thirty years.", "Giving a slow, checkable layer under the fast daily transits."],
  cannot: ["It cannot date an event.", "The progressed ascendant and progressed house cusps are not computed here."],
  caution: "The one-day-per-year rule is a convention, not a measurement. Nothing in the sky is read at the progressed date.",
};

LEARN_TABLE.solarReturn = {
  system: "solarReturn",
  label: "Solar return",
  what: [
    "Once a year the Sun comes back to the exact degree it held at your birth. A solar return chart is cast for that instant and read for the twelve months that follow.",
    "It is the one chart here whose date is exact, because the moment is fixed by the Sun.",
  ],
  method: [
    { step: "The target", detail: "The Sun's longitude at your birth, to a hundredth of a degree." },
    { step: "The search", detail: "The app scans a year a day at a time and bisects the crossing to find the minute the Sun returns." },
    { step: "The chart", detail: "Planets and the ascendant are computed for that moment at your birth place." },
    { step: "The year house", detail: "The house that rules your question is read in the return chart, with its ruler." },
  ],
  goodAt: ["An exact date, unlike almost everything else in astrology.", "Describing the conditions of a year rather than one event."],
  cannot: ["It cannot answer yes or no.", "It is only exact for the place it is cast for: the ascendant moves about a degree every four minutes."],
  caution: "Cast for a different city on the day, it is a different chart. This app always uses your birth place.",
};

LEARN_TABLE.transits = {
  system: "transits",
  label: "Transit calendar",
  what: [
    "A transit is where a planet is now, measured against where your planets were at birth. The calendar lists the exact moments the angle becomes perfect.",
    "It is the only method here that produces a list of dates rather than a reading of character.",
  ],
  method: [
    { step: "The points", detail: "Your Sun, Moon, ascendant and the cusp of the house that rules your question." },
    { step: "The bodies", detail: "Jupiter, Saturn and Mars. The Sun, Moon, Mercury and Venus are left out because they repeat the same angles every month." },
    { step: "The search", detail: "A day at a time for twelve months, then bisection to the minute of the crossing." },
    { step: "Retrogrades", detail: "A planet that turns back perfects the same aspect up to three times, and every pass is listed." },
  ],
  goodAt: ["Giving concrete dates you can look back on.", "Showing which parts of the year touch the matter you asked about."],
  cannot: ["It cannot say what will happen on a date.", "No study shows that a transit date predicts an event."],
  caution: "Read a transit as a window of days either side, not a single instant.",
};

LEARN_TABLE.chaldean = {
  system: "chaldean",
  label: "Chaldean numerology",
  what: [
    "Chaldean numerology values every letter from 1 to 8 and never uses 9. That is the clearest thing that separates it from the Pythagorean system most people meet first.",
    "It reads a name letter by letter, and the birth date separately, so it gives character numbers rather than a chart.",
  ],
  method: [
    { step: "The table", detail: "A I J Q Y are 1; B K R 2; C G L S 3; D M T 4; E H N X 5; U V W 6; O Z 7; F P 8. No letter is 9." },
    { step: "Name number", detail: "Every letter of the name is added and the total reduces to one digit. Chaldean does not use master numbers." },
    { step: "Soul urge and personality", detail: "The vowels alone give the soul urge, the consonants alone the personality. Y is counted as a consonant." },
    { step: "Birth numbers", detail: "The day of the month reduces to the psychic number; the whole date reduces to the destiny number." },
    { step: "The compound", detail: "The two-digit total before reduction is reported, because Chaldean reads it." },
  ],
  goodAt: ["Arithmetic you can check by hand.", "A second, different number for the same name, which shows how much the table itself decides."],
  cannot: ["It cannot time anything or describe a chart.", "It changes when the spelling changes.", "Compound-number meanings are not carried in this app."],
  caution: "It needs a name, which is why it only appears when one is saved. The name you enter may not be the one on your birth certificate.",
};

export const LEARN = LEARN_TABLE as Record<SystemId, LearnScreen>;

export const SYSTEM_LEARN_ORDER: SystemId[] = [
  "western", "vedic", "kp", "jaimini", "prashna", "chinese", "tarot", "numerology",
];
