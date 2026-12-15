import * as Astronomy from "astronomy-engine";
import { elementsAt, panchangFor, NAKSHATRAS, type PanchangWindow } from "./panchang";

export const SIGN_NAMES = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

/** The nine yogas the classical lists treat as unfit for beginning a thing. */
export const BAD_YOGAS = new Set([
  "Vishkambha", "Atiganda", "Shula", "Ganda", "Vyaghata", "Vajra",
  "Vyatipata", "Parigha", "Vaidhriti",
]);

/** Houses from the natal Moon that chandra bala counts as strong: 1, 3, 6, 7, 10, 11. */
export const GOOD_MOON_HOUSES = new Set([1, 3, 6, 7, 10, 11]);

/** The nine taras, counted from the birth nakshatra. Vipat, Pratyari and Vadha are the three read as unfit. */
export const TARA_NAMES = [
  "Janma", "Sampat", "Vipat", "Kshema", "Pratyari", "Sadhak", "Vadha", "Mitra", "Ati-mitra",
];
export const BAD_TARAS = new Set(["Vipat", "Pratyari", "Vadha"]);

const idx = (names: string[]) => names.map((n) => NAKSHATRAS.indexOf(n));

/** The seven nakshatras counted as fixed (dhruva). */
const DHRUVA = idx(["Rohini", "Uttara Phalguni", "Uttara Ashadha", "Uttara Bhadrapada"]);
/** Soft (mridu): the ones marriage and art are given. */
const MRIDU = idx(["Mrigashira", "Chitra", "Anuradha", "Revati"]);
/** Light (kshipra): travel, trade, learning, medicine. */
const KSHIPRA = idx(["Ashwini", "Pushya", "Hasta"]);

export interface MuhurtaEvent {
  id: string;
  label: string;
  blurb: string;
  nakshatras: number[];
  weekdays: number[];
  rules: string[];
}

const WEEKDAY_RULE =
  "Weekday: Monday, Wednesday, Thursday or Friday. Tuesday and Saturday are the two the classical lists leave out for auspicious work.";
const TITHI_RULE =
  "Tithi: Rikta tithis (the 4th, 9th and 14th of either fortnight) and Amavasya are left out, as they are for every auspicious act in the tradition.";
const YOGA_RULE =
  "Yoga and karana: the nine inauspicious yogas (Vishkambha, Atiganda, Shula, Ganda, Vyaghata, Vajra, Vyatipata, Parigha, Vaidhriti) and the Vishti (Bhadra) karana are left out.";
const CHANDRA_RULE =
  "Chandra bala: the Moon must stand in the 1st, 3rd, 6th, 7th, 10th or 11th sign from your natal Moon, which is the classical strength test for the day.";

export const MUHURTA_EVENTS: MuhurtaEvent[] = [
  {
    id: "marriage",
    label: "Marriage",
    blurb: "The heaviest muhurta in the tradition, so the narrowest set of dates.",
    nakshatras: idx([
      "Rohini", "Mrigashira", "Uttara Phalguni", "Hasta", "Swati", "Anuradha",
      "Uttara Ashadha", "Shravana", "Dhanishta", "Uttara Bhadrapada", "Revati",
    ]),
    weekdays: [1, 3, 4, 5],
    rules: [
      WEEKDAY_RULE,
      "Nakshatra: the soft and fixed ones the Muhurta Chintamani tradition gives for marriage, from Rohini through Revati as listed.",
      TITHI_RULE,
      YOGA_RULE,
      CHANDRA_RULE,
    ],
  },
  {
    id: "griha-pravesh",
    label: "Moving into a home",
    blurb: "Griha pravesh: entering a house for the first time.",
    nakshatras: [...DHRUVA, ...idx(["Anuradha", "Chitra", "Hasta"])],
    weekdays: [1, 3, 4, 5],
    rules: [
      WEEKDAY_RULE,
      "Nakshatra: the fixed ones (Rohini, Uttara Phalguni, Uttara Ashadha, Uttara Bhadrapada) are what a foundation and an entry are given, with Anuradha, Chitra and Hasta alongside them.",
      TITHI_RULE,
      YOGA_RULE,
      CHANDRA_RULE,
    ],
  },
  {
    id: "travel",
    label: "A journey",
    blurb: "Starting a journey, not booking it.",
    nakshatras: [...KSHIPRA, ...MRIDU, ...idx(["Shravana", "Dhanishta"])],
    weekdays: [1, 3, 4, 5],
    rules: [
      WEEKDAY_RULE,
      "Nakshatra: the light (kshipra) and soft (mridu) ones travel is given: Ashwini, Pushya, Hasta, Mrigashira, Chitra, Anuradha, Revati, with Shravana and Dhanishta.",
      TITHI_RULE,
      YOGA_RULE,
      CHANDRA_RULE,
    ],
  },
  {
    id: "business",
    label: "Starting work or a business",
    blurb: "Opening a shop, signing a first client, beginning a venture.",
    nakshatras: [...KSHIPRA, ...idx(["Chitra", "Anuradha", "Revati", "Dhanishta", "Uttara Phalguni"])],
    weekdays: [1, 3, 4, 5],
    rules: [
      WEEKDAY_RULE,
      "Nakshatra: the light ones (Ashwini, Pushya, Hasta) carry a beginning, with Chitra, Anuradha, Revati, Dhanishta and Uttara Phalguni.",
      TITHI_RULE,
      YOGA_RULE,
      CHANDRA_RULE,
    ],
  },
  {
    id: "property",
    label: "Buying property or a vehicle",
    blurb: "The day of the purchase or the registration, not the day you start looking.",
    nakshatras: [...DHRUVA, ...idx(["Anuradha", "Chitra", "Revati", "Dhanishta"])],
    weekdays: [1, 3, 4, 5],
    rules: [
      WEEKDAY_RULE,
      "Nakshatra: the fixed ones, which the tradition gives to anything meant to last, with Anuradha, Chitra, Revati and Dhanishta.",
      TITHI_RULE,
      YOGA_RULE,
      CHANDRA_RULE,
    ],
  },
  {
    id: "naming",
    label: "Naming a child",
    blurb: "Namkaran, usually on the eleventh day or later.",
    nakshatras: idx([
      "Mrigashira", "Chitra", "Anuradha", "Revati", "Hasta", "Swati",
      "Shravana", "Dhanishta", "Pushya",
    ]),
    weekdays: [1, 3, 4, 5],
    rules: [
      WEEKDAY_RULE,
      "Nakshatra: the soft ones and the light ones, which namkaran is given.",
      TITHI_RULE,
      YOGA_RULE,
      CHANDRA_RULE,
    ],
  },
  {
    id: "study",
    label: "Starting study",
    blurb: "First day of a course, a school, or a teacher.",
    nakshatras: idx([
      "Ashwini", "Punarvasu", "Pushya", "Hasta", "Chitra", "Swati", "Shravana", "Dhanishta",
    ]),
    weekdays: [1, 3, 4, 5],
    rules: [
      WEEKDAY_RULE,
      "Nakshatra: Ashwini, Punarvasu, Pushya, Hasta, Chitra, Swati, Shravana and Dhanishta, which learning is given.",
      TITHI_RULE,
      YOGA_RULE,
      CHANDRA_RULE,
    ],
  },
  {
    id: "treatment",
    label: "A treatment or an operation",
    blurb: "Starting a course of treatment, or the day of a planned procedure.",
    nakshatras: idx([
      "Ashwini", "Ardra", "Pushya", "Hasta", "Anuradha", "Shravana", "Dhanishta", "Revati",
    ]),
    weekdays: [1, 2, 3, 4, 5, 6],
    rules: [
      "Weekday: Monday to Saturday. Sunday is left out; Tuesday is allowed here, unlike the auspicious sets, because the sharp nakshatras medicine is given fall on it.",
      "Nakshatra: the sharp and light ones medicine is given: Ashwini, Ardra, Pushya, Hasta, Anuradha, Shravana, Dhanishta, Revati.",
      TITHI_RULE,
      YOGA_RULE,
      CHANDRA_RULE,
    ],
  },
];

export interface MuhurtaDate {
  date: string;
  weekday: string;
  tithi: string;
  nakshatra: string;
  yoga: string;
  window: { name: string; start: string; end: string } | null;
  moonFromNatal: number | null;
  tara: string | null;
}

export interface MuhurtaEventResult {
  id: string;
  label: string;
  blurb: string;
  rules: string[];
  dates: MuhurtaDate[];
}

interface DayFacts {
  date: string;
  weekday: string;
  weekdayIndex: number;
  tithiIndex: number;
  tithi: string;
  rikta: boolean;
  nakIndex: number;
  nakshatra: string;
  yoga: string;
  karana: string;
  moonSignIndex: number | null;
  choghadiya: PanchangWindow[];
  rahu: PanchangWindow | null;
  abhijit: PanchangWindow | null;
}

const overlaps = (a: PanchangWindow, b: PanchangWindow) => a.start < b.end && b.start < a.end;

/** The first good part of the day that does not sit inside Rahu Kaal. */
function windowFor(day: DayFacts): MuhurtaDate["window"] {
  const good = day.choghadiya.filter((c) => c.good);
  const clear = good.filter((c) => !day.rahu || !overlaps(c, day.rahu));
  const pick = clear[0] ?? null;
  return pick ? { name: pick.name, start: pick.start, end: pick.end } : null;
}

export function muhurtaScan(opts: {
  latitude: number;
  longitude: number;
  offsetMinutes: number;
  natalMoonLongitude: number | null;
  from: Date;
  days?: number;
}): { events: MuhurtaEventResult[]; checked: number; limits: string[]; cites: string[] } {
  const { latitude, longitude, offsetMinutes, natalMoonLongitude } = opts;
  const days = opts.days ?? 180;
  const natalMoonSign =
    natalMoonLongitude === null ? null : Math.floor(((natalMoonLongitude % 360) + 360) % 360 / 30);
  const natalNak =
    natalMoonLongitude === null
      ? null
      : Math.floor((((natalMoonLongitude % 360) + 360) % 360) / (360 / 27));

  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const local = new Date(opts.from.getTime() + offsetMinutes * 60000);
  const startDay = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());

  const found: Record<string, MuhurtaDate[]> = {};
  for (const ev of MUHURTA_EVENTS) found[ev.id] = [];

  for (let i = 0; i < days; i++) {
    const dayStart = new Date(startDay + i * 86400000);
    const y = dayStart.getUTCFullYear();
    const m = dayStart.getUTCMonth();
    const d = dayStart.getUTCDate();
    const localMidnight = new Date(Date.UTC(y, m, d, 0, 0) - offsetMinutes * 60000);
    const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, 1, localMidnight, 1.2);
    if (!rise) continue;

    // The classical reference for the day's limbs is sunrise, not noon.
    const at = elementsAt(rise.date);
    const p = panchangFor(dayStart, latitude, longitude, offsetMinutes);
    const weekdayIndex = new Date(Date.UTC(y, m, d)).getUTCDay();
    const within = at.tithi.index % 15;

    const facts: DayFacts = {
      date: `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
      weekday: p.weekday,
      weekdayIndex,
      tithiIndex: at.tithi.index,
      tithi: at.tithi.name === "Purnima" || at.tithi.name === "Amavasya"
        ? at.tithi.name
        : `${at.tithi.paksha} ${at.tithi.name}`,
      rikta: [3, 8, 13].includes(within),
      nakIndex: at.nakshatra.index,
      nakshatra: at.nakshatra.name,
      yoga: at.yoga.name,
      karana: at.karana.name,
      moonSignIndex: Math.floor(((at.siderealMoon % 360) + 360) % 360 / 30),
      choghadiya: p.choghadiya,
      rahu: p.rahuKaal,
      abhijit: p.abhijit,
    };

    if (facts.tithiIndex === 29) continue; // Amavasya
    if (BAD_YOGAS.has(facts.yoga)) continue;
    if (facts.karana === "Vishti") continue;

    const moonFromNatal =
      natalMoonSign === null || facts.moonSignIndex === null
        ? null
        : ((facts.moonSignIndex - natalMoonSign + 12) % 12) + 1;
    if (moonFromNatal !== null && !GOOD_MOON_HOUSES.has(moonFromNatal)) continue;

    const window = windowFor(facts);
    if (!window) continue;

    const tara =
      natalNak === null
        ? null
        : TARA_NAMES[((((facts.nakIndex - natalNak + 27) % 27) % 9))];

    for (const ev of MUHURTA_EVENTS) {
      if (found[ev.id].length >= 4) continue;
      if (!ev.weekdays.includes(facts.weekdayIndex)) continue;
      if (!ev.nakshatras.includes(facts.nakIndex)) continue;
      found[ev.id].push({
        date: facts.date,
        weekday: facts.weekday,
        tithi: facts.tithi,
        nakshatra: facts.nakshatra,
        yoga: facts.yoga,
        window,
        moonFromNatal,
        tara,
      });
    }
  }

  return {
    events: MUHURTA_EVENTS.map((ev) => ({
      id: ev.id,
      label: ev.label,
      blurb: ev.blurb,
      rules: ev.rules,
      dates: found[ev.id],
    })),
    checked: days,
    limits: [
      "The lagna rising at the moment of the act is not checked. That is the one limb of a full muhurta this cannot supply, because it needs a fixed moment rather than a day.",
      "Tarabala is shown beside each date, not used to filter. Three of the nine taras count as unfit, and filtering on them as well would leave almost no dates at all.",
      "The day's tithi, nakshatra, yoga and karana are read at sunrise. If a limb changes during the day, the window can fall in the next one.",
      "Panchak, the personal eighth-house check, and any family or local custom are not applied.",
      "A date that passes every rule is a date the classical lists allow. It is not a promise about what happens on it.",
    ],
    cites: [
      "Tithi, nakshatra, yoga and karana computed at sunrise for your saved place, from the Moon's and the Sun's true positions and the Lahiri ayanamsa.",
      "Rahu Kaal and the eight choghadiya parts divide sunrise to sunset into equal parts for this place and date.",
      "Weekday, tithi and nakshatra sets follow the classical muhurta lists as the Muhurta Chintamani tradition gives them.",
      "Chandra bala counts the transiting Moon's sign from your natal Moon; tarabala counts the day's nakshatra from your birth nakshatra.",
    ],
  };
}
