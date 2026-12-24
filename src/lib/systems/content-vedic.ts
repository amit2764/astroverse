import type { BirthChartResult } from "@/lib/astrology/types";
import { appDayIso } from "@/lib/app-day";
import type { Topic } from "./readings";
import {
  DASHA_YEARS,
  NAKSHATRA_LORDS,
  PLANET_FUNCTION,
  RULERS,
  SIGN_READING,
  antardashaOf,
  dateText,
  dignityText,
  dashaSequence,
  houseSign,
  nextAntardasha,
  ordinal,
  planetsInHouse,
  wordOrdinal,
  type DashaPeriod,
  type ReadingSection,
} from "./lore";
import { sadeSatiPeriods } from "@/lib/astrology/sadesati";
import { transitHits } from "@/lib/astrology/timing";
import * as Astronomy from "astronomy-engine";

export function padaOf(longitude: number): { nakshatraIndex: number; pada: number } {
  const nakLength = 360 / 27;
  const norm = ((longitude % 360) + 360) % 360;
  const nakshatraIndex = Math.floor(norm / nakLength);
  const within = norm % nakLength;
  return { nakshatraIndex, pada: Math.floor(within / (nakLength / 4)) + 1 };
}


// --- Benefic transits and Sade Sati ------------------------------------------

const BENEFICS: Array<{ name: string; body: Astronomy.Body }> = [
  { name: "Venus", body: Astronomy.Body.Venus },
  { name: "Jupiter", body: Astronomy.Body.Jupiter },
];

export interface BeneficHit {
  when: string;
  planet: string;
  aspect: string;
  target: string;
  tone: "supportive" | "testing" | "intense";
  retrograde: boolean;
}

/**
 * The exact dates, in the next `months`, when Venus or Jupiter perfects an aspect to
 * the point that rules the question, to the ascendant, or to the natal Moon. These are
 * the classical benefic passages over a house, and they come from the same ephemeris
 * as everything else, not from a table.
 */
export function beneficHits(
  sidereal: BirthChartResult,
  topic: Topic,
  now: Date,
  months = 24
): BeneficHit[] {
  // The transit positions this compares against are tropical, so the sidereal points are
  // brought back to the tropical frame with the ayanamsa. Over a two-year window the
  // ayanamsa itself moves about 0.03 degrees, which is far inside the aspect orbs.
  const ayanamsa = sidereal.ayanamsaDegrees ?? 0;
  const toTropical = (longitude: number) => (((longitude + ayanamsa) % 360) + 360) % 360;
  const points: Array<{ name: string; longitude: number }> = [];
  if (sidereal.houses.length === 12) {
    points.push({ name: `${wordOrdinal(topic.houses[0])} house cusp`, longitude: toTropical(sidereal.houses[topic.houses[0] - 1]) });
    points.push({ name: "ascendant", longitude: toTropical(sidereal.houses[0]) });
  }
  const moon = sidereal.planets.find((p) => p.planet === "Moon");
  if (moon) points.push({ name: "Moon", longitude: toTropical(moon.longitude) });
  return transitHits(points, now, months, BENEFICS).map((h) => ({
    when: h.when.toISOString().slice(0, 10),
    planet: h.planet,
    aspect: h.aspect,
    target: h.target,
    tone: h.tone,
    retrograde: h.retrograde,
  }));
}

export interface SadeSatiState {
  phase: "rising" | "peak" | "setting";
  sign: string;
  start: string;
  end: string;
  periodEnd: string;
}

/** Where Saturn is in its seven-and-a-half-year passage over the natal Moon, if it is in one. */
export function sadeSatiNow(sidereal: BirthChartResult, now: Date): SadeSatiState | null {
  const moon = sidereal.planets.find((p) => p.planet === "Moon");
  if (!moon) return null;
  const today = appDayIso(now);
  const moonSignIndex = Math.floor((((moon.longitude % 360) + 360) % 360) / 30);
  const from = new Date(now.getTime() - 4 * 365.25 * 86400000);
  for (const period of sadeSatiPeriods(moonSignIndex, from, 14)) {
    if (period.start > today || period.end < today) continue;
    const phase = period.phases.find((p) => p.start <= today && p.end >= today);
    if (phase) {
      return { phase: phase.phase, sign: phase.sign, start: phase.start, end: phase.end, periodEnd: period.end };
    }
  }
  return null;
}

const SADE_SATI_PLAIN: Record<SadeSatiState["phase"], string> = {
  rising: "the pressure is building rather than at its height, and it is felt in sleep, money and the sense of being behind",
  peak: "this is the middle and heaviest stretch, where one area of life keeps asking for attention",
  setting: "the pressure is easing off, and what is left is the tidying up",
};

export function vedicSections(
  sidereal: BirthChartResult,
  birthUtc: Date,
  topic: Topic,
  now: Date,
  ctx: { primary: number; secondary: number }
): ReadingSection[] {
  const { primary, secondary } = ctx;
  const lagna = sidereal.ascendantSign ?? sidereal.sunSign;
  const primarySign = houseSign(sidereal, primary);
  const secondarySign = houseSign(sidereal, secondary);
  const houseLord = RULERS[primarySign];
  const lordPos = sidereal.planets.find((p) => p.planet === houseLord) ?? null;
  const moon = sidereal.planets.find((p) => p.planet === "Moon")!;
  const nakshatra = moon.nakshatra ?? "unknown";
  const { pada } = padaOf(moon.longitude);
  const periods = dashaSequence(moon.longitude, birthUtc, now, 3);
  const dasha = periods[0];
  const next = periods[1];
  const after = periods[2];
  const sub = antardashaOf(dasha, now);
  const nextSub = nextAntardasha(dasha, now);
  const [planetA] = topic.planets;
  const topicPlanetPos = sidereal.planets.find((p) => p.planet === planetA) ?? null;
  const inPrimary = planetsInHouse(sidereal, primary);
  const nakshatraLord = NAKSHATRA_LORDS[padaOf(moon.longitude).nakshatraIndex % 9];

  const subIsLord = sub.lord === houseLord;
  const antardashaBody =
    `Inside that mahadasha you are in the [[antardasha]] of ${sub.lord}, from ${dateText(sub.startsAt)} to ${dateText(sub.endsAt)}. The sub-period lord is the planet actually steering day-to-day events: the mahadasha sets the decade, the antardasha sets the stretch of months.\n\n` +
    `After it comes ${nextSub.lord}, starting ${dateText(nextSub.startsAt)}. ` +
    (subIsLord
      ? `Because ${sub.lord} is also the lord of your ${wordOrdinal(primary)} house, this sub-period is one of the live windows for this question.`
      : `Because neither ${sub.lord} nor ${nextSub.lord} rules your ${wordOrdinal(primary)} house, this stretch is background for the question rather than the moment it turns.`);

  const nextText = next
    ? `After ${dasha.lord} comes ${next.lord}, from ${dateText(next.startsAt)} to ${dateText(next.endsAt)}, ${next.years} years long.` +
      (next.lord === houseLord
        ? ` ${next.lord} rules your ${wordOrdinal(primary)} house, so this question becomes central when that period opens.`
        : ` ${next.lord} does not rule the ${wordOrdinal(primary)} house, so expect this matter to move to the background then.`) +
      (after ? ` Then ${after.lord} from ${dateText(after.startsAt)}.` : "") +
      `\n\nThe [[vimshottari]] sequence is fixed and long, which is why a Vedic reading can give dates at all: the order of periods is arithmetic, not interpretation.`
    : "No further period falls inside the computed window.";

  const sections: ReadingSection[] = [];

  sections.push({
    title: `Your lagna: ${lagna}`,
    body: `In the sidereal zodiac your [[lagna]] is ${lagna}${sidereal.ascendantDegree !== null ? ` at ${sidereal.ascendantDegree}°` : ""}, and every [[house]] in this reading is counted from it. The lagna is the frame you meet life through: ${SIGN_READING[lagna].core}.\n\nBecause the sidereal frame sits about 24° behind the [[tropical]] one, this is usually one sign earlier than the Western ascendant. Both are computed from the same birth moment; they are different measurements, not a disagreement.`,
    cites: [
      `Lagna: ${lagna}${sidereal.ascendantDegree !== null ? ` ${sidereal.ascendantDegree}°` : ""}`,
      `Ayanamsa: ${sidereal.ayanamsaDegrees}° (Lahiri)`,
    ],
  });

  sections.push({
    title: `The ${wordOrdinal(primary)} house from lagna: ${primarySign}`,
    body: `From a ${lagna} lagna, the ${wordOrdinal(primary)} house, which rules ${topic.label.toLowerCase()}, falls in ${primarySign}. The house is the department, the sign is how that department behaves: ${SIGN_READING[primarySign].core}.\n\nIn practice that reads as: ${SIGN_READING[primarySign].inMatter}.${inPrimary.length ? ` ${inPrimary.join(" and ")} ${inPrimary.length === 1 ? "sits" : "sit"} in the house, which makes it louder than a house with nothing in it.` : " No planet sits in the house, so it is read through its lord, which is the next section."}`,
    cites: [
      `${ordinal(primary)} house from lagna: ${primarySign}`,
      inPrimary.length ? `Occupants: ${inPrimary.join(", ")}` : "No occupants",
    ],
  });

  sections.push({
    title: `The lord of the matter: ${houseLord}`,
    body: `${primarySign} is ruled by ${houseLord}, so ${houseLord} is the planet that actually carries this question. In your chart ${houseLord} sits ${lordPos ? `${lordPos.sign} ${lordPos.degreeInSign}°, ${dignityText(houseLord, lordPos.sign)}, in the ${wordOrdinal(lordPos.house ?? 1)} house${lordPos.retrograde ? ", retrograde" : ""}` : "outside the computed chart"}.\n\nThat is the working mechanism: ${PLANET_FUNCTION[houseLord]} is where the matter gets decided, and its [[dignity]] says how much room it has to act.`,
    cites: [
      `Lord of the ${ordinal(primary)} house: ${houseLord}`,
      lordPos ? `${houseLord}: ${lordPos.sign} ${lordPos.degreeInSign}°, house ${lordPos.house}` : `${houseLord}: not placed`,
      lordPos ? `Dignity: ${dignityText(houseLord, lordPos.sign)}` : "Dignity: unknown",
    ],
  });

  sections.push({
    title: `Moon and nakshatra: ${nakshatra}`,
    body: `Your Moon sits in ${moon.sign} ${moon.degreeInSign}°, in the [[nakshatra]] ${nakshatra}, pada ${pada} of 4, whose lord is ${nakshatraLord}. The Moon is the emotional grain of a chart: it says how this question feels from the inside rather than how it looks.\n\nThe [[pada]] narrows it further, and it is also the first thing that becomes uncertain when a birth time is approximate, because the Moon moves about half a degree an hour.`,
    cites: [
      `Moon: ${moon.sign} ${moon.degreeInSign}°`,
      `Nakshatra: ${nakshatra}, pada ${pada}, lord ${nakshatraLord}`,
    ],
  });

  sections.push({
    title: `Mahadasha: the ${dasha.lord} period`,
    body: `You are in a [[mahadasha]] of ${dasha.lord}, which runs from ${dateText(dasha.startsAt)} to ${dateText(dasha.endsAt)}: ${dasha.elapsedYears} years in, of ${dasha.years}. The running period is the theme the whole stretch is organised around, so ${topic.label.toLowerCase()} questions are decided through ${PLANET_FUNCTION[dasha.lord] ?? dasha.lord} until it turns.\n\nA [[dasha]] does not decide the outcome. It decides which part of your life gets the attention and the pressure.`,
    cites: [
      `Mahadasha: ${dasha.lord}, ${dateText(dasha.startsAt)} to ${dateText(dasha.endsAt)}`,
      `Elapsed: ${dasha.elapsedYears} of ${dasha.years} years`,
    ],
  });

  sections.push({
    title: `Antardasha: ${sub.lord} inside it`,
    body: antardashaBody,
    cites: [
      `Antardasha: ${sub.lord}, ${dateText(sub.startsAt)} to ${dateText(sub.endsAt)}`,
      `Next antardasha: ${nextSub.lord} from ${dateText(nextSub.startsAt)}`,
    ],
  });

  sections.push({
    title: next ? `Next mahadasha: ${next.lord} from ${dateText(next.startsAt)}` : "Next mahadasha",
    body: nextText,
    cites: next
      ? [`Next: ${next.lord}, ${dateText(next.startsAt)} to ${dateText(next.endsAt)}`, `Length: ${next.years} years`]
      : ["No further period inside the computed window"],
  });

  sections.push({
    title: `${planetA} in the sidereal chart`,
    body: topicPlanetPos
      ? `${planetA} sits in ${topicPlanetPos.sign} ${topicPlanetPos.degreeInSign}°, ${dignityText(planetA, topicPlanetPos.sign)}, in the ${wordOrdinal(topicPlanetPos.house ?? 1)} house${topicPlanetPos.retrograde ? ", retrograde" : ""}${topicPlanetPos.nakshatra ? `, in ${topicPlanetPos.nakshatra}` : ""}. For ${topic.label.toLowerCase()} this is the second working planet after the house lord: it says how the answer arrives, not whether it will.\n\nWhere ${planetA} is weak by [[dignity]], the reading is describing effort rather than ease, and that is a fact about the chart rather than a verdict.`
      : `${planetA} is not placed in this chart, so this question is read only through the house and its lord.`,
    cites: topicPlanetPos
      ? [`${planetA}: ${topicPlanetPos.sign} ${topicPlanetPos.degreeInSign}°, house ${topicPlanetPos.house}`]
      : [`${planetA}: not placed`],
  });

  const benefics = beneficHits(sidereal, topic, now, 24);
  const firstBenefic = benefics[0] ?? null;
  sections.push({
    title: firstBenefic
      ? `The next benefic passage: ${firstBenefic.planet} ${firstBenefic.aspect.toLowerCase()} your ${firstBenefic.target}`
      : "No benefic passage in the next two years",
    body: firstBenefic
      ? `${firstBenefic.planet} perfects a ${firstBenefic.aspect.toLowerCase()} to your ${firstBenefic.target} on ${dateText(firstBenefic.when)}${firstBenefic.retrograde ? ", retrograde, so the passage is repeated" : ""}. ${
          firstBenefic.tone === "supportive"
            ? "A benefic on a supportive angle is the classical window in which a matter that has been waiting can be moved."
            : "A benefic on a conjunction or an opposition is read as intensity rather than ease: the matter gets louder rather than easier."
        }\n\nOver the next two years the passages to these points are: ${benefics
          .slice(0, 6)
          .map((h) => `${h.planet} ${h.aspect.toLowerCase()} your ${h.target} on ${dateText(h.when)}`)
          .join("; ")}. Venus moves quickly, so only its passages to the point that rules this question, the ascendant and the Moon are counted; Jupiter is the slower of the two and the more significant.`
      : `Neither Venus nor Jupiter perfects an aspect to your ${wordOrdinal(primary)} cusp, your ascendant or your Moon inside the next two years. That is a real absence rather than a refusal: the classical benefic timing has nothing to offer this question in that window, so the dasha is the only timing there is.`,
    cites: benefics.slice(0, 8).map((h) => `${dateText(h.when)}: ${h.planet} ${h.aspect} ${h.target}${h.retrograde ? " R" : ""}`),
  });

  const sadeSati = sadeSatiNow(sidereal, now);
  if (sadeSati) {
    sections.push({
      title: `Sade Sati: ${sadeSati.phase} phase, until ${dateText(sadeSati.end)}`,
      body: `Saturn is transiting ${sadeSati.sign}, which is the ${sadeSati.phase === "rising" ? "twelfth" : sadeSati.phase === "peak" ? "same" : "second"} sign from your natal Moon, so you are in the ${sadeSati.phase} phase of [[sade-sati]]. In plain terms, ${SADE_SATI_PLAIN[sadeSati.phase]}.\n\nThis phase runs to ${dateText(sadeSati.end)}, and the whole seven-and-a-half-year passage ends on ${dateText(sadeSati.periodEnd)}. Sade Sati is read as pressure on the Moon's matters, not as misfortune, and it does not decide the outcome of any single question.`,
      cites: [
        `Saturn transiting ${sadeSati.sign}`,
        `Phase: ${sadeSati.phase}, ${sadeSati.start} to ${sadeSati.end}`,
        `Passage ends: ${sadeSati.periodEnd}`,
      ],
    });
  }

  sections.push({
    title: "What would change this reading",
    body: `A birth time off by more than a few minutes moves the [[lagna]] degree and can move the [[dasha]] start by weeks; an hour can move it by months. If the lagna changed sign, the ${wordOrdinal(primary)} house would fall in a different sign and every section here would be rewritten.\n\nIf the reading does not fit, check the birth time and the birthplace before doubting the method.`,
    cites: [
      `Lagna degree: ${sidereal.ascendantDegree}`,
      `Dasha start: ${dateText(dasha.startsAt)}`,
    ],
  });

  sections.push({
    title: "What this chart cannot answer",
    body: `It cannot name a person or a date for an event, and it cannot give medical, legal or financial advice. It cannot tell you what someone else will do. What it can do is place you in a period, name the planet carrying the question, and tell you which stretch of months is live.`,
    limit: true,
    cites: ["Lahiri ayanamsa, whole-sign houses, Vimshottari dasha counted from the Moon's nakshatra"],
  });

  return sections;
}

export function vedicNoTimeSections(sidereal: BirthChartResult, topic: Topic): ReadingSection[] {
  const moon = sidereal.planets.find((p) => p.planet === "Moon")!;
  const nakshatra = moon.nakshatra ?? "unknown";
  const { pada } = padaOf(moon.longitude);

  return [
    {
      title: "Why there is no lagna",
      body: `The [[lagna]] is the rising degree, and it moves through a whole sign in about two hours. Without a birth time any lagna would be a guess, and a guessed lagna moves every [[house]] in the reading. So this reading stops at the Moon.`,
      cites: ["No birth time: lagna and houses not cast"],
      limit: true,
    },
    {
      title: `Moon in ${moon.sign}, ${nakshatra}`,
      body: `At midday your sidereal Moon is at ${moon.sign} ${moon.degreeInSign}°, in ${nakshatra}, pada ${pada}. The Moon travels roughly half a degree an hour, so the [[nakshatra]] holds for a few hours either side of that and the exact [[pada]] is unknown. In nakshatra terms, the grain of ${topic.label.toLowerCase()} for you is set by ${nakshatra} rather than by a house.`,
      cites: [`Moon: ${moon.sign} ${moon.degreeInSign}° in ${nakshatra} (at midday)`],
    },
    {
      title: "The sidereal frame is still real",
      body: `Your [[sidereal]] Sun is in ${sidereal.sunSign} and the [[ayanamsa]] applied is ${sidereal.ayanamsaDegrees}° (Lahiri). Those are computed from the date alone and are exact; only the time-dependent parts are missing.`,
      cites: [`Ayanamsa: ${sidereal.ayanamsaDegrees}° (Lahiri)`, `Sun: ${sidereal.sunSign}`],
    },
    {
      title: "What the Moon can still say",
      body: `The Moon is the emotional grain of a chart, and it does not need houses to be read. ${SIGN_READING[moon.sign].inMatter}, read at the level of feeling rather than of department.`,
      cites: [`Moon sign: ${moon.sign}`],
    },
    {
      title: "No dasha without a time",
      body: `A [[dasha]] start depends on the exact Moon longitude, and the Moon moves about half a degree an hour. With no birth time the period boundaries would be guesses dressed up as dates, so none are given here: the dasha is not computed from a guessed time.`,
      cites: ["Dasha not computed: no birth time"],
      limit: true,
    },
    {
      title: "What to add",
      body: `A birth time, even an approximate one from a family member or a birth certificate, turns this into a full Vedic reading with a [[lagna]], twelve [[house|houses]], the lord of this matter and a real [[mahadasha]] with dates.`,
      cites: ["Missing: birth time"],
    },
  ];
}
