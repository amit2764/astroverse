import type { BirthChartResult } from "@/lib/astrology/types";
import type { Topic } from "./readings";
import { antardashaSeries, dashaSequence, dignityOf, houseSign, ordinal, wordOrdinal, type ReadingSection } from "./lore";
import { composeVerdict, houseScore, leanFromScore, windowAround, windowBetween, type Lean } from "./verdict";
import * as Astronomy from "astronomy-engine";

const STEMS = ["Jia", "Yi", "Bing", "Ding", "Wu", "Ji", "Geng", "Xin", "Ren", "Gui"];
const STEM_ELEMENT = ["Wood", "Wood", "Fire", "Fire", "Earth", "Earth", "Metal", "Metal", "Water", "Water"];
const BRANCHES = ["Rat", "Ox", "Tiger", "Rabbit", "Dragon", "Snake", "Horse", "Goat", "Monkey", "Rooster", "Dog", "Pig"];

const NAKSHATRA_LORDS = ["Ketu", "Venus", "Sun", "Moon", "Mars", "Rahu", "Jupiter", "Saturn", "Mercury"];
const DASHA_YEARS: Record<string, number> = {
  Ketu: 7, Venus: 20, Sun: 6, Moon: 10, Mars: 7, Rahu: 18, Jupiter: 16, Saturn: 19, Mercury: 17,
};

const norm = (d: number) => ((d % 360) + 360) % 360;

export interface Pillar {
  label: string;
  stem: string;
  branch: string;
  element: string;
  polarity: "yang" | "yin";
}

/** The four pillars, computed from the date, the local hour and the Sun's longitude. */
export function fourPillars(
  birthDate: string,
  birthUtc: Date,
  localHour: number,
  sunLongitude: number
): { pillars: Pillar[]; yearNumber: number; monthIndex: number } {
  const [yearText, monthText, dayText] = birthDate.split("-");
  let year = Number(yearText);
  // The Chinese year turns at Lichun, around 4 February, when the Sun reaches 315°.
  if (Number(monthText) < 2 || (Number(monthText) === 2 && Number(dayText) < 4)) year -= 1;

  const yearStem = ((year - 4) % 10 + 10) % 10;
  const yearBranch = ((year - 4) % 12 + 12) % 12;

  // Month: the solar month, 30° of Sun longitude each, starting at 315° for the Tiger month.
  const monthIndex = Math.floor(norm(sunLongitude - 315) / 30);
  const monthBranch = (2 + monthIndex) % 12;
  const monthStem = ((yearStem * 2 + monthIndex + 2) % 10 + 10) % 10;

  // Day: the sexagenary day count, anchored on the Julian day number.
  const jdn = Math.floor(birthUtc.getTime() / 86400000 + 2440587.5);
  const dayIndex = ((jdn + 49) % 60 + 60) % 60;
  const dayStem = dayIndex % 10;
  const dayBranch = dayIndex % 12;

  // Hour: two-hour branches from 23:00, stem from the day stem.
  const hourBranch = Math.floor(((localHour + 1) % 24) / 2) % 12;
  const hourStem = ((dayStem * 2 + hourBranch) % 10 + 10) % 10;

  const make = (label: string, stem: number, branch: number): Pillar => ({
    label,
    stem: STEMS[stem],
    branch: BRANCHES[branch],
    element: STEM_ELEMENT[stem],
    polarity: stem % 2 === 0 ? "yang" : "yin",
  });

  return {
    pillars: [
      make("Year", yearStem, yearBranch),
      make("Month", monthStem, monthBranch),
      make("Day", dayStem, dayBranch),
      make("Hour", hourStem, hourBranch),
    ],
    yearNumber: year,
    monthIndex,
  };
}

/**
 * What each element means for the reader, said as a thing to notice and a thing to do. The
 * element names themselves stay in Explore why: his 02:08 brief, "the wood of the year" is
 * not a phrase a person can act on.
 */
const ELEMENT_MEANING: Record<string, { headline: string; step: string }> = {
  Wood: {
    headline: "It grows slowly - early signs matter more than early promises.",
    step: "Start small and let it build: give this weeks of steady effort rather than one push.",
  },
  Fire: {
    headline: "It opens once it is said aloud - say it, then move.",
    step: "Say the thing out loud to the person it concerns, then act the same week.",
  },
  Earth: {
    headline: "Nothing settles until the ground does - patience is the work.",
    step: "Wait for the ground to settle before you ask for an answer, not after.",
  },
  Metal: {
    headline: "It is decided by a clean line - draw it and hold it.",
    step: "Decide what you will and will not accept, and say it once, plainly.",
  },
  Water: {
    headline: "It moves by going around - change the approach, not the goal.",
    step: "Change the route rather than the aim: ask differently, or ask someone else.",
  },
};

/** "a" or "an", for the element that follows: an earth day master, a wood one. */
function art(word: string): string {
  return /^[aeiou]/i.test(word) ? "an" : "a";
}

function Art(word: string): string {
  return /^[aeiou]/i.test(word) ? "An" : "A";
}

export function chineseReading(
  birthDate: string,
  birthUtc: Date,
  localHour: number,
  sunLongitude: number,
  topic: Topic,
  now: Date
) {
  const { pillars } = fourPillars(birthDate, birthUtc, localHour, sunLongitude);
  const [yearP, monthP, dayP, hourP] = pillars;
  const animal = yearP.branch;
  const element = yearP.element;
  const dayElement = dayP.element;

  const nextYear = new Date(Date.UTC(now.getUTCFullYear() + 1, 1, 4));
  const sections: ReadingSection[] = [
    {
      title: `Your year: ${yearP.stem} ${animal}`,
      body: `Your birth year falls under the ${element} ${animal}, ${yearP.polarity} ${element.toLowerCase()} in the sexagenary cycle. In Chinese reading the animal is the outward manner and the element is the substance underneath it, so this pair describes how you meet the world rather than what happens to you.\n\nFor ${topic.label.toLowerCase()}, a ${element} ${animal} reads as: the question is handled the way ${animal.toLowerCase()} handles things, with ${element.toLowerCase()} as the material you work in.`,
      cites: [`Year pillar: ${yearP.stem} ${animal}`, `Element: ${element}, ${yearP.polarity}`],
    },
    {
      title: `Your day master: ${dayP.stem}`,
      body: `The day pillar is the one Chinese astrology treats as you: ${dayP.stem} ${dayP.branch}, ${art(dayElement)} ${dayElement.toLowerCase()} day. Where the year animal is the mask, the day stem is the self, and the branch under it is the seat.\n\n${Art(dayElement)} ${dayElement.toLowerCase()} day master in a ${topic.label.toLowerCase()} question tends to want ${dayElement === "Water" ? "movement and a way around the obstacle" : dayElement === "Wood" ? "growth and something to push against" : dayElement === "Fire" ? "visibility and momentum" : dayElement === "Earth" ? "stability and something to hold" : "structure and a clear edge"}.`,
      cites: [`Day pillar: ${dayP.stem} ${dayP.branch}`, `Day element: ${dayElement}`],
    },
    {
      title: `The month pillar: ${monthP.stem} ${monthP.branch}`,
      body: `The month pillar is the season you were born into and, in BaZi, the strongest single influence on how the chart balances. Yours is ${monthP.stem} ${monthP.branch}, ${monthP.element.toLowerCase()} in a ${monthP.polarity} phase.\n\nThis is the one pillar that changes every month of the year, so it is read as the environment the question sits in rather than as a fixed trait.`,
      cites: [`Month pillar: ${monthP.stem} ${monthP.branch}`, `Solar month index: ${Math.floor(norm(sunLongitude - 315) / 30) + 1}`],
    },
    {
      title: `The hour pillar: ${hourP.stem} ${hourP.branch}`,
      body: `The hour pillar, ${hourP.stem} ${hourP.branch}, is read as the private self and the later part of life. It only exists because you have a birth time; without one this pillar would be a guess and this reading would say so instead of filling it in.`,
      cites: [`Hour pillar: ${hourP.stem} ${hourP.branch}`, `Local hour used: ${localHour}:00`],
    },
    {
      title: "Where the elements are thin",
      body: `Counting the four pillars, this chart carries ${countElements(pillars)}. In BaZi the element that appears least is the one the person keeps having to borrow from other people or from circumstances.\n\nThat is the practical use of the four pillars: not prediction, but which resource the question keeps asking you for.`,
      cites: [`Element count: ${countElements(pillars)}`],
    },
    {
      title: "What this cannot answer",
      body: `The four pillars are cast here from the date, the local hour and the Sun's longitude. The ten-year luck pillars, the hidden stems inside each branch and the useful-god analysis are not computed, so this reading describes the chart's structure and not its timing. The day boundary is taken at midnight; schools that start the day at 23:00 would shift a late-evening birth by one day pillar.`,
      cites: ["Computed: year, month, day and hour pillars", "Not computed: luck pillars, hidden stems, useful god"],
      limit: true,
    },
  ];

  // The lean, from the five-element relation between the day master (the self in
  // BaZi) and the element of the year now running: what feeds the self supports the
  // matter, what controls the self strains it.
  const yearElementNow = yearElementOf(now.getUTCFullYear());
  const relation = elementRelation(dayElement, yearElementNow);
  const chineseWindow = nextSolarMonthWindow(now, dayElement);

  return {
    verdict: composeVerdict({
      topicId: topic.id,
      lean: relation.lean,
      confidence: relation.strong ? "moderate" : "low",
      window: chineseWindow,
      // The day master leads in plain words, and the animal says how the question is met.
      // The meaning on the card, no element names and no "dog-style": what he would notice.
      headline: ELEMENT_MEANING[dayElement].headline,
      watch: `Watch for the first small sign of movement rather than a big gesture: a ${animal.toLowerCase()}'s way is to take its time and then commit.`,
      // The day master is what decides, so the step keys on the same element as the headline.
      step: ELEMENT_MEANING[dayElement].step,
      // The headline already says how it is met, so the paragraph says it once more only as
      // what it looks like in practice.
      takeaway: `The year gives a ${element} ${animal}, and the day stem makes ${art(dayElement)} ${dayElement.toLowerCase()} day master. The animal is how you meet things and the day master is what decides for you, so the pace is set by both.`,
    }),
    headline: `${element} ${animal} · ${dayP.stem} day master`,
    summary: `Four pillars for this moment: ${pillars.map((p) => `${p.stem} ${p.branch}`).join(", ")}. The year gives the ${element} ${animal}, and the day stem ${dayP.stem} is the self the chart is read around.`,
    // The headline already says how it is met, so this says what that looks like in practice.
    answer: `In practice that means ${element === "Water" ? "the matter moves by going around the obstacle rather than through it" : element === "Wood" ? "it grows into itself slowly and visibly, so early signs matter more than early promises" : element === "Fire" ? "it moves fastest once it is out in the open, so saying it aloud is part of the work" : element === "Earth" ? "nothing settles until the ground does, so patience is the active ingredient" : "it is decided by cutting a clean line and holding it"}.`,
    evidence: [
      ...pillars.map((p) => `${p.label}: ${p.stem} ${p.branch} (${p.element}, ${p.polarity})`),
      `Next year turns at Lichun, around ${nextYear.toISOString().slice(0, 10)}`,
    ],
    sections,
  };
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function countElements(pillars: Pillar[]): string {
  const counts: Record<string, number> = {};
  for (const p of pillars) counts[p.element] = (counts[p.element] ?? 0) + 1;
  return Object.entries(counts)
    .map(([element, count]) => `${element} ${count}`)
    .join(", ");
}


// --- Five-element relation ---------------------------------------------------

const GENERATES: Record<string, string> = {
  Wood: "Fire", Fire: "Earth", Earth: "Metal", Metal: "Water", Water: "Wood",
};
const CONTROLS: Record<string, string> = {
  Wood: "Earth", Earth: "Water", Water: "Fire", Fire: "Metal", Metal: "Wood",
};

/** The element of a sexagenary year, from its stem. */
export function yearElementOf(year: number): string {
  const stem = (((year - 4) % 10) + 10) % 10;
  return STEM_ELEMENT[stem];
}

/**
 * How the year's element stands to the day master. In BaZi the year element that
 * feeds the day master is a resource, the one that controls it is pressure, and the
 * one it controls is wealth; the peers and the output are neutral for a decision.
 */
export function elementRelation(dayElement: string, yearElement: string): { lean: Lean; strong: boolean; note: string } {
  if (GENERATES[yearElement] === dayElement) {
    return { lean: "supportive", strong: true, note: `${yearElement} feeds ${dayElement}` };
  }
  if (CONTROLS[dayElement] === yearElement) {
    return { lean: "supportive", strong: false, note: `${dayElement} controls ${yearElement}` };
  }
  if (GENERATES[dayElement] === yearElement) {
    return { lean: "mixed", strong: false, note: `${dayElement} feeds ${yearElement}` };
  }
  if (CONTROLS[yearElement] === dayElement) {
    return { lean: "challenging", strong: true, note: `${yearElement} controls ${dayElement}` };
  }
  return { lean: "mixed", strong: false, note: `${dayElement} and ${yearElement} are the same element` };
}

/**
 * The next solar month whose element feeds the day master, as a dated window. The
 * solar months are 30° of the Sun's longitude each, starting at 315° for the Tiger
 * month; the boundary is found by scanning the Sun's own position, not assumed.
 */
export function nextSolarMonthWindow(now: Date, dayElement: string) {
  const boundaries: Date[] = [];
  const start = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  let previous = Math.floor(norm(Astronomy.SunPosition(new Date(start)).elon) / 30);
  for (let day = 1; day <= 420; day += 1) {
    const when = new Date(start + day * 86400000);
    const index = Math.floor(norm(Astronomy.SunPosition(when).elon) / 30);
    if (index !== previous) {
      // Bisect the day to the hour, so the boundary is a real moment.
      let low = when.getTime() - 86400000;
      let high = when.getTime();
      for (let i = 0; i < 12; i += 1) {
        const mid = (low + high) / 2;
        if (Math.floor(norm(Astronomy.SunPosition(new Date(mid)).elon) / 30) === previous) low = mid;
        else high = mid;
      }
      boundaries.push(new Date(high));
      previous = index;
    }
    if (boundaries.length >= 14) break;
  }

  for (let i = 0; i < boundaries.length - 1; i += 1) {
    const from = boundaries[i];
    const to = boundaries[i + 1];
    const yearOfMonth = from.getUTCFullYear();
    const yearStem = (((yearOfMonth - 4) % 10) + 10) % 10;
    const monthIndex = Math.floor(norm(Astronomy.SunPosition(new Date(from.getTime() + 86400000)).elon - 315) / 30);
    const monthStem = (((yearStem * 2 + monthIndex + 2) % 10) + 10) % 10;
    const monthElement = STEM_ELEMENT[monthStem];
    if (monthElement === dayElement || GENERATES[monthElement] === dayElement) {
      return {
        from: from.toISOString().slice(0, 10),
        to: to.toISOString().slice(0, 10),
        label: "a solar month whose element feeds what you are made of.",
      };
    }
  }
  return null;
}

// --- KP ---------------------------------------------------------------------

export interface KpPoint {
  point: string;
  longitude: number;
  sign: string;
  nakshatra: string;
  starLord: string;
  subLord: string;
}

/** The KP sub-lord: the nakshatra split into Vimshottari slices, starting from its own lord. */
export function subLordOf(longitude: number): { nakshatraIndex: number; starLord: string; subLord: string } {
  const span = 360 / 27;
  const n = norm(longitude);
  const nakshatraIndex = Math.floor(n / span);
  const starLord = NAKSHATRA_LORDS[nakshatraIndex % 9];
  const within = n % span;
  const startIndex = nakshatraIndex % 9;
  let cursor = 0;
  for (let i = 0; i < 9; i += 1) {
    const lord = NAKSHATRA_LORDS[(startIndex + i) % 9];
    const width = (span * DASHA_YEARS[lord]) / 120;
    if (within < cursor + width) return { nakshatraIndex, starLord, subLord: lord };
    cursor += width;
  }
  return { nakshatraIndex, starLord, subLord: starLord };
}

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];
const NAK = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
  "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
  "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada",
  "Uttara Bhadrapada", "Revati",
];

export function kpPoints(chart: BirthChartResult): KpPoint[] {
  const points: KpPoint[] = [];
  if (chart.houses.length === 12) {
    chart.houses.forEach((cusp, index) => {
      const { starLord, subLord, nakshatraIndex } = subLordOf(cusp);
      points.push({
        point: `${ordinal(index + 1)} cusp`,
        longitude: Number(norm(cusp).toFixed(2)),
        sign: SIGNS[Math.floor(norm(cusp) / 30) % 12],
        nakshatra: NAK[nakshatraIndex],
        starLord,
        subLord,
      });
    });
  }
  for (const planet of chart.planets) {
    const { starLord, subLord, nakshatraIndex } = subLordOf(planet.longitude);
    points.push({
      point: planet.planet,
      longitude: Number(norm(planet.longitude).toFixed(2)),
      sign: planet.sign,
      nakshatra: NAK[nakshatraIndex],
      starLord,
      subLord,
    });
  }
  return points;
}


// --- KP significators --------------------------------------------------------

export interface Significators {
  house: number;
  /** Planets sitting in the house. */
  occupants: string[];
  /** The star lord of the house cusp. */
  cuspStarLord: string | null;
  /** Planets sitting in the nakshatra of an occupant. */
  inOccupantStars: string[];
  /** Planets sitting in the nakshatra of the cusp's star lord. */
  inCuspLordStar: string[];
  /** Strongest first: occupant, then the cusp's star lord, then the stars around them. */
  ranked: string[];
}

/**
 * KP significators for one house. The classical hierarchy is: the planets in the
 * house, then the star lord of its cusp, then the planets in the stars of those two
 * groups. A planet signifies what its star lord owns, which is why the second and
 * fourth steps read the nakshatra rather than the house.
 */
export function significatorsFor(chart: BirthChartResult, house: number): Significators {
  const hasHouses = chart.houses.length === 12;
  const occupants = chart.planets.filter((p) => p.house === house).map((p) => p.planet);
  const cuspStarLord = hasHouses ? subLordOf(chart.houses[house - 1]).starLord : null;

  const starOf = (planet: string) => {
    const pos = chart.planets.find((p) => p.planet === planet);
    return pos ? subLordOf(pos.longitude).starLord : null;
  };

  const inOccupantStars = chart.planets
    .filter((p) => occupants.some((o) => starOf(o) === p.planet) && !occupants.includes(p.planet))
    .map((p) => p.planet);
  const inCuspLordStar =
    cuspStarLord === null
      ? []
      : chart.planets
          .filter((p) => starOf(cuspStarLord) === p.planet && !occupants.includes(p.planet) && !inOccupantStars.includes(p.planet))
          .map((p) => p.planet);

  const ranked = [...new Set([...occupants, ...(cuspStarLord ? [cuspStarLord] : []), ...inOccupantStars, ...inCuspLordStar])];
  return { house, occupants, cuspStarLord, inOccupantStars, inCuspLordStar, ranked };
}

/**
 * The next Vimshottari sub-period handed to a planet that signifies the matter. KP
 * calls this the fructification period: the dasha and bhukti that actually deliver what
 * the significators promise. It walks the same cycle the Vedic chart runs, three
 * mahadashas deep, and returns the first sub-period that belongs to a significator.
 */
function kpFructificationWindow(
  chart: BirthChartResult,
  now: Date,
  significators: Set<string>
): { from: string; to: string; label: string } | null {
  const moon = chart.planets.find((p) => p.planet === "Moon");
  const birthUtc = new Date(chart.metadata.utcTimestamp);
  if (!moon || Number.isNaN(birthUtc.getTime())) return null;
  for (const maha of dashaSequence(moon.longitude, birthUtc, now, 3)) {
    for (const sub of antardashaSeries(maha, now, 9)) {
      if (!significators.has(sub.lord)) continue;
      const from = new Date(sub.startsAt);
      const to = new Date(sub.endsAt);
      if (to.getTime() <= now.getTime()) continue;
      return windowBetween(
        from,
        to,
        now,
        `the ${sub.lord} sub-period inside the ${maha.lord} mahadasha, which KP counts among the significators for this matter.`
      );
    }
  }
  return null;
}

export function kpReading(chart: BirthChartResult, topic: Topic, now: Date) {
  const hasHouses = chart.houses.length === 12;
  const primary = topic.houses[0];
  const cusp = hasHouses ? chart.houses[primary - 1] : null;
  const cuspSub = cusp !== null ? subLordOf(cusp) : null;
  const moon = chart.planets.find((p) => p.planet === "Moon")!;
  const moonSub = subLordOf(moon.longitude);
  const ascSub = hasHouses ? subLordOf(chart.houses[0]) : null;
  const points = kpPoints(chart);
  const weekdayLord = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"][now.getUTCDay()];
  // KP answers yes or no from the significators: the houses of gain for the matter
  // (2, 7, 11) against the houses of denial (1, 6, 10), with the cusp's sub lord
  // deciding which side it falls on.
  const gainHouses = [2, 7, 11];
  const denyHouses = [1, 6, 10];
  const gain = gainHouses.flatMap((h) => significatorsFor(chart, h).ranked.map((planet) => ({ planet, house: h })));
  const deny = denyHouses.flatMap((h) => significatorsFor(chart, h).ranked.map((planet) => ({ planet, house: h })));
  const decisiveNow = cuspSub ? cuspSub.subLord : moonSub.subLord;
  const forMatter = gain.filter((g) => g.planet === decisiveNow).map((g) => g.house);
  const againstMatter = deny.filter((g) => g.planet === decisiveNow).map((g) => g.house);

  const sections: ReadingSection[] = [];

  sections.push({
    title: "What KP reads, and why it is different",
    body: `Krishnamurti Paddhati does not stop at the sign a planet sits in. It takes the [[nakshatra]] the planet occupies, then splits that nakshatra into nine unequal slices, one per planet, and asks which slice it lands in. The lord of that slice is the [[sub-lord|sub lord]].\n\nA planet's star lord says what it is working for; its sub lord says whether it will actually deliver. That is the whole method, and it is why KP readings sound so specific about yes and no.`,
    cites: ["Method: nakshatra lord plus sub lord for every cusp and planet"],
  });

  if (cuspSub && cusp !== null) {
    sections.push({
      title: `The ${wordOrdinal(primary)} cusp: ${SIGNS[Math.floor(norm(cusp) / 30) % 12]}, sub lord ${cuspSub.subLord}`,
      body: `The ${wordOrdinal(primary)} house rules ${topic.label.toLowerCase()}, and in your chart it begins at ${norm(cusp).toFixed(2)}°, in ${NAK[cuspSub.nakshatraIndex]} nakshatra, whose star lord is ${cuspSub.starLord} and whose sub lord is ${cuspSub.subLord}.\n\nIn KP the sub lord of the question's cusp is the deciding planet. If that planet supports the houses of the matter, the answer is yes; if it does not, the answer is no, however good the rest of the chart looks.`,
      cites: [
        `${ordinal(primary)} cusp: ${norm(cusp).toFixed(2)}°`,
        `Star lord: ${cuspSub.starLord}`,
        `Sub lord: ${cuspSub.subLord}`,
      ],
    });
  }

  sections.push({
    title: `The Moon's sub lord: ${moonSub.subLord}`,
    body: `Your Moon sits at ${moon.sign} ${moon.degreeInSign}°, in ${NAK[moonSub.nakshatraIndex]}, star lord ${moonSub.starLord}, sub lord ${moonSub.subLord}. KP treats the Moon as the mind asking the question, and its sub lord as the thing the mind is actually fixed on.\n\nThat makes ${moonSub.subLord} the planet to watch in this matter: it is where the question keeps returning, whether or not you say so out loud.`,
    cites: [`Moon: ${moon.sign} ${moon.degreeInSign}°`, `Moon sub lord: ${moonSub.subLord}`],
  });

  sections.push({
    title: "Ruling planets for this moment",
    body: `KP casts the ruling planets at the moment of reading: the day lord (${weekdayLord} today), the Moon's star lord (${moonSub.starLord}), the Moon's sub lord (${moonSub.subLord})${ascSub ? `, the ascendant's star lord (${ascSub.starLord}) and its sub lord (${ascSub.subLord})` : ""}.\n\nWhen the ruling planets agree with the sub lord of the question's cusp, KP reads the matter as live right now rather than merely possible.`,
    cites: [
      `Day lord: ${weekdayLord}`,
      `Moon star lord: ${moonSub.starLord}, sub lord: ${moonSub.subLord}`,
      ...(ascSub ? [`Ascendant star lord: ${ascSub.starLord}, sub lord: ${ascSub.subLord}`] : []),
    ],
  });

  const table = points.filter((p) => !p.point.includes("cusp"));
  sections.push({
    title: "Every planet's star lord and sub lord",
    body: table
      .map((p) => `${p.point} in ${p.sign} ${p.longitude % 30 < 1 ? "" : ""}${p.nakshatra}: ${p.starLord} / ${p.subLord}`)
      .join(". ") + ".\n\nRead the table as a chain: a planet delivers only what its sub lord permits, and the sub lord's own position decides the rest.",
    cites: table.map((p) => `${p.point}: ${p.starLord} → ${p.subLord}`),
  });

  if (hasHouses) {
    const gainText = gainHouses
      .map((h) => `${wordOrdinal(h)}: ${significatorsFor(chart, h).ranked.join(", ") || "none"}`)
      .join("; ");
    const denyText = denyHouses
      .map((h) => `${wordOrdinal(h)}: ${significatorsFor(chart, h).ranked.join(", ") || "none"}`)
      .join("; ");
    sections.push({
      title: `Significators: ${decisiveNow} answers for ${forMatter.length ? `house ${forMatter.join(" and ")}` : "neither side"}`,
      body: `KP decides a question by which significators the cusp's sub lord belongs to. The houses of gain for a matter are the second, seventh and eleventh; the houses of denial are the first, sixth and tenth.\n\nSignificators of gain: ${gainText}.\n\nSignificators of denial: ${denyText}.\n\nThe deciding planet here is ${decisiveNow}, and it is a significator of ${forMatter.length && againstMatter.length ? `both sides (gain ${forMatter.join(", ")}, denial ${againstMatter.join(", ")}), which KP reads as a promise that is delayed rather than refused` : forMatter.length ? `gain, through house ${forMatter.join(" and ")}` : againstMatter.length ? `denial, through house ${againstMatter.join(" and ")}` : "neither side, so KP reads no promise either way in this chart"}.`,
      cites: [
        ...gainHouses.map((h) => `Gain, house ${h}: ${significatorsFor(chart, h).ranked.join(", ") || "none"}`),
        ...denyHouses.map((h) => `Denial, house ${h}: ${significatorsFor(chart, h).ranked.join(", ") || "none"}`),
        `Deciding planet: ${decisiveNow}`,
      ],
    });
  }

  sections.push({
    title: "What this cannot answer",
    body: `The sub-lords and the significators are computed; the ruling-planet theory at the exact moment of a query and the fructification periods are not, so no date is given. Without a birth time there are no cusps, no significators of a house, and the house half of this reading is missing rather than guessed.`,
    cites: ["Computed: star lords, sub lords, significators of 2, 7, 11 against 1, 6, 10", "Not computed: fructification periods"],
    limit: true,
  });

  const decisive = cuspSub ? cuspSub.subLord : moonSub.subLord;
  const kpLean = forMatter.length && !againstMatter.length ? "supportive" : againstMatter.length && !forMatter.length ? "challenging" : "mixed";
  // KP dates a matter by the dasha and bhukti of the planets that signify it: the cusp's
  // sub lord, plus the significators of the houses of gain for the question. That is a
  // real period in the same Vimshottari cycle the Vedic chart runs, so the window is
  // computed here rather than borrowed, and the label names the sub-period that delivers.
  const significators = new Set<string>([decisive, ...gain.map((g) => g.planet)]);
  const kpWindow = cuspSub ? kpFructificationWindow(chart, now, significators) : null;
  const kpVerdict = composeVerdict({
    topicId: topic.id,
    lean: kpLean,
    confidence: cuspSub ? "moderate" : "low",
    window: kpWindow,
    // Plain first: the planet that decides, and what it says, in one breath. "Sub lord" and
    // "cusp" move into the basis behind Explore why, where the reader has asked for them.
    headline:
      kpLean === "supportive"
        ? `${cap(decisive)} decides this - and it promises the matter.`
        : kpLean === "challenging"
          ? `${cap(decisive)} decides this - and it refuses the matter.`
          : `${cap(decisive)} decides this - and it points both ways.`,
    // No sub lords: what the reader would actually notice in themselves.
    watch: `Notice what your mind keeps returning to about this: that pull, more than the facts, is what decides it.`,
    step: `Watch ${decisive}: the matter delivers in its period, not before it.`,
    // The paragraph says the same thing as the headline in everyday words: the deciding
    // planet, the ones read with it, and which side of the chart they fall on. The house
    // numbers and the sub-lord method stay in the basis and the sections.
    takeaway: `${decisive} decides this question. ${forMatter.length && !againstMatter.length ? "Everything that carries it points to yes, and nothing points the other way." : againstMatter.length && !forMatter.length ? "Everything that carries it points to no, and nothing points the other way." : "It is pulled in both directions: part of the chart says yes and part says no, which is why the answer is a wait rather than a yes or a no."}`,
    basis: cuspSub
      ? `The ${ordinal(primary)} cusp's sub lord is ${decisive}, and the planets signifying this matter are ${Array.from(significators).join(", ")}${againstMatter.length ? `, with the ${Array.from(new Set(againstMatter)).map((h) => wordOrdinal(h)).join(" and ")} house denying it` : ""}.`
      : null,
    honesty: cuspSub
      ? null
      : "Without a birth time there are no cusps, so KP's deciding planet cannot be found and no period can be timed.",
  });

  return {
    verdict: kpVerdict,
    headline: cuspSub
      ? `${cap(wordOrdinal(primary))} cusp sub lord ${cuspSub.subLord}`
      : `Moon sub lord ${moonSub.subLord}`,
    summary: `KP reading: the ${wordOrdinal(primary)} cusp falls in ${cuspSub ? NAK[cuspSub.nakshatraIndex] : "an uncast house"}, and its sub lord is ${decisive}. The Moon's sub lord is ${moonSub.subLord}.`,
    answer: cuspSub
      ? `In KP the ${wordOrdinal(primary)} cusp's sub lord decides this: ${decisive}. ${decisive === weekdayLord || decisive === moonSub.subLord ? `That planet is also a ruling planet today, so KP reads ${topic.label.toLowerCase()} as live now rather than theoretical.` : `It is not among today's ruling planets, so KP reads the matter as present but not yet active.`}`
      : `Without a birth time there are no cusps, so KP's deciding planet cannot be identified. The Moon's sub lord is ${moonSub.subLord}, which is all this chart can offer.`,
    evidence: [
      `Sub-lord method: nakshatra split into Vimshottari slices`,
      ...(cuspSub ? [`${ordinal(primary)} cusp sub lord: ${cuspSub.subLord}`] : []),
      `Moon sub lord: ${moonSub.subLord}`,
      `Day lord: ${weekdayLord}`,
    ],
    sections,
  };
}
