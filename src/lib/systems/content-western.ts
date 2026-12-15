import type { BirthChartResult } from "@/lib/astrology/types";
import type { Topic } from "./readings";
import {
  PLANET_FUNCTION,
  RULERS,
  SIGN_READING,
  degreeText,
  houseSign,
  ordinal,
  planetLine,
  planetsInHouse,
  signOf,
  wordOrdinal,
  type ReadingSection,
} from "./lore";
import { findTransitAspects, getTransitPositions } from "@/lib/astrology/transits";

const ASPECT_ANGLE: Record<string, number> = {
  Conjunction: 0, Sextile: 60, Square: 90, Trine: 120, Opposition: 180,
};

/** First time in the next `months` when a transiting planet hits `natalLongitude`. */
export function nextTransitHit(
  natalLongitude: number,
  from: Date,
  months = 18
): { when: Date; planet: string; aspect: string; orb: number } | null {
  const stepDays = 7;
  for (let day = 0; day <= months * 30; day += stepDays) {
    const when = new Date(from.getTime() + day * 86400000);
    for (const transit of getTransitPositions(when)) {
      let diff = Math.abs(transit.longitude - natalLongitude);
      if (diff > 180) diff = 360 - diff;
      for (const [aspect, angle] of Object.entries(ASPECT_ANGLE)) {
        if (Math.abs(diff - angle) <= 1.2) {
          return { when, planet: transit.planet, aspect, orb: Number(Math.abs(diff - angle).toFixed(2)) };
        }
      }
    }
  }
  return null;
}

export function westernSections(
  chart: BirthChartResult,
  topic: Topic,
  date: Date,
  ctx: { primary: number; secondary: number; ruler: string }
): ReadingSection[] {
  const { primary, secondary, ruler } = ctx;
  const [planetA, planetB] = topic.planets;
  const primarySign = houseSign(chart, primary);
  const secondarySign = houseSign(chart, secondary);
  const rulerPos = planetLine(chart, ruler);
  const inPrimary = planetsInHouse(chart, primary);
  const transits = getTransitPositions(date);
  const aspects = findTransitAspects(chart, date);
  const relevantAspect =
    aspects.find((a) => a.transitPlanet === planetA) ??
    aspects.find((a) => a.transitPlanet === ruler) ??
    aspects[0];

  const natalAspects = chart.aspects.filter(
    (a) => [a.planetA, a.planetB].includes(ruler) || [a.planetA, a.planetB].includes(planetA)
  );
  const strongest = [...natalAspects].sort((a, b) => a.orb - b.orb)[0];

  const sections: ReadingSection[] = [];

  sections.push({
    title: `The ${wordOrdinal(primary)} house: where this question lives`,
    body: `For ${topic.label.toLowerCase()}, a Western chart is read from the ${wordOrdinal(primary)} house, which in your chart begins in ${primarySign} at ${(chart.houses[primary - 1] % 30).toFixed(2)}° on the cusp. A house runs the way its sign runs, so this department of your life behaves like ${primarySign}: ${SIGN_READING[primarySign].core}. In practice, ${SIGN_READING[primarySign].inMatter}.\n\nThe sign is only the flavour. What decides the outcome is which planets sit inside the [[house]] and who [[ruler|rules]] the sign on it, which is what the next two sections read.`,
    cites: [
      `${ordinal(primary)} house cusp: ${primarySign} ${(chart.houses[primary - 1] % 30).toFixed(2)}°`,
      inPrimary.length ? `Planets in the house: ${inPrimary.join(", ")}` : "No planets inside the house",
    ],
  });

  sections.push({
    title: `The ruler of the question: ${ruler}`,
    body: `${primarySign} is ruled by ${ruler}, and in your chart ${ruler} sits in ${degreeText(chart, ruler)}. That placement, not the house itself, is where the matter actually gets decided: ${PLANET_FUNCTION[ruler]} is filtered through ${signOf(chart, ruler)}, which means ${SIGN_READING[signOf(chart, ruler)].inMatter}.\n\n${rulerPos?.house ? `Because it sits in your ${ordinal(rulerPos.house)} house, the answer keeps being routed through that area of life.` : "It has no house placement, so only its sign can be read."}${rulerPos?.retrograde ? ` It is also [[retrograde]], which usually means the matter is handled inwardly first and acted on later.` : ""}`,
    cites: [
      `Ruler of the ${ordinal(primary)} house: ${ruler}`,
      `${ruler}: ${degreeText(chart, ruler)}`,
      `Dispositor chain: ${ruler} in ${signOf(chart, ruler)}, ruled by ${RULERS[signOf(chart, ruler)]}`,
    ],
  });

  sections.push({
    title: `${planetA} and ${planetB}: the two planets this question is read through`,
    body: `${planetA} sits in ${degreeText(chart, planetA)} and ${planetB} in ${degreeText(chart, planetB)}. In a ${topic.label.toLowerCase()} reading ${planetA} carries ${PLANET_FUNCTION[planetA]} and ${planetB} carries ${PLANET_FUNCTION[planetB]}, and both are [[natal]] placements rather than transits.\n\n${planetA} in ${signOf(chart, planetA)} means ${SIGN_READING[signOf(chart, planetA)].inMatter}. ${planetB} in ${signOf(chart, planetB)} adds a second, different note: ${SIGN_READING[signOf(chart, planetB)].inMatter}. Where the two disagree, the reading is describing two real needs rather than a contradiction.`,
    cites: [
      `${planetA}: ${degreeText(chart, planetA)}`,
      `${planetB}: ${degreeText(chart, planetB)}`,
    ],
  });

  sections.push({
    title: strongest ? `How ${strongest.planetA} and ${strongest.planetB} actually meet` : "How the planets relate",
    body: strongest
      ? `${strongest.planetA} and ${strongest.planetB} are in a [[${strongest.aspect.toLowerCase()}]] with an [[orb]] of ${strongest.orb}°, the tightest [[natal]] angle touching the planets this question is read through. ${describeAspect(strongest.aspect, strongest.planetA, strongest.planetB)}\n\nAspect patterns matter more than single placements, because a planet on its own is a trait and two planets in aspect are a situation.`
      : `No [[natal]] aspect between ${ruler}, ${planetA} and ${planetB} falls inside the orb this app uses, so each placement is read on its own here. That usually means the parts of this question stay separate in your life rather than pulling on each other.`,
    cites: strongest
      ? [`${strongest.planetA} ${strongest.aspect.toLowerCase()} ${strongest.planetB}, orb ${strongest.orb}°`]
      : ["No natal aspect inside orb between the ruler and the topic planets"],
  });

  sections.push({
    title: "Your ascendant, and why the answer sounds like you",
    body: `Your [[ascendant]] is ${chart.ascendantSign}${chart.ascendantDegree !== null ? ` at ${chart.ascendantDegree}°` : ""}, and every house in this reading is counted from it. That is why the same question asked by two people born on the same day gets a different answer: the ascendant decides which sign lands on the ${wordOrdinal(primary)} house.\n\nA ${chart.ascendantSign} ascendant handles life the way ${chart.ascendantSign} does: ${SIGN_READING[chart.ascendantSign ?? "Aries"].core}. Everything below is read through that frame.`,
    cites: [
      `Ascendant: ${chart.ascendantSign}${chart.ascendantDegree !== null ? ` ${chart.ascendantDegree}°` : ""}`,
      `Houses: equal houses, 30° each from the ascendant`,
    ],
  });

  sections.push({
    title: "The Moon: what you actually need here",
    body: `The Moon is in ${degreeText(chart, "Moon")}. The [[moon-sign|Moon]] is the part of a chart that says what makes you feel safe, which in a ${topic.label.toLowerCase()} question matters more than what you think you want. ${SIGN_READING[signOf(chart, "Moon")].inMatter}.\n\nWhere the ${wordOrdinal(primary)} house describes the situation and ${ruler} describes the mechanism, the Moon describes the need underneath both.`,
    cites: [`Moon: ${degreeText(chart, "Moon")}`],
  });

  const rulerLongitude = rulerPos?.longitude ?? 0;
  const hit = nextTransitHit(rulerLongitude, date, 18);
  sections.push({
    title: "Timing: when this actually moves",
    body: relevantAspect
      ? `Right now transiting ${relevantAspect.transitPlanet} is ${relevantAspect.aspect.toLowerCase()} your natal ${relevantAspect.natalPoint} within ${relevantAspect.orb}°, which is ${toneOf(relevantAspect.tone)}. Transiting ${transits[0].planet} is in ${transits[0].sign}${transits[0].retrograde ? " retrograde" : ""}, so the general weather leans ${SIGN_READING[transits[0].sign].core}.\n\n${hit ? `Further out, transiting ${hit.planet} reaches a ${hit.aspect.toLowerCase()} to your natal ${ruler} around ${dateText(hit.when)}. That is a [[transit]], not a promise: it marks the window when this question is most likely to move, not the outcome.` : `No slow [[transit]] to your natal ${ruler} lands inside the next eighteen months, so this question is unlikely to be decided by the sky alone in that window.`}`
      : `There is no tight [[transit]] to your Sun, Moon or [[ascendant]] today. ${hit ? `The next real one is transiting ${hit.planet} reaching your natal ${ruler} around ${dateText(hit.when)}.` : "None of the slow planets reaches a sensitive point in the next eighteen months."}`,
    cites: [
      `Today: ${transits.slice(0, 3).map((t) => `${t.planet} in ${t.sign}${t.retrograde ? " R" : ""}`).join(", ")}`,
      ...(relevantAspect
        ? [`Transit ${relevantAspect.transitPlanet} ${relevantAspect.aspect.toLowerCase()} natal ${relevantAspect.natalPoint}, orb ${relevantAspect.orb}°`]
        : []),
      ...(hit ? [`Next hit to natal ${ruler}: ${hit.planet} ${hit.aspect.toLowerCase()} on ${dateText(hit.when)}`] : []),
    ],
  });

  sections.push({
    title: "What would change this reading",
    body: `Three things would change it. A birth time wrong by more than about twenty minutes would move the [[ascendant]] and could move the ${wordOrdinal(primary)} house into a different sign entirely, which would rewrite sections one, two and five. The ${wordOrdinal(secondary)} house, the secondary house for this question, begins in ${secondarySign}; it is read as support to the ${wordOrdinal(primary)}, not as a second answer. And if ${ruler} sat in a different house, the mechanism would run through that area of life instead.\n\nIf the reading describes a situation you do not recognise, check the birth time before concluding the method is wrong.`,
    cites: [
      `Primary house: ${ordinal(primary)} in ${primarySign}`,
      `Secondary house: ${ordinal(secondary)} in ${secondarySign}`,
      `Ruler ${ruler} at ${rulerPos ? `${rulerPos.sign} ${rulerPos.degreeInSign}°` : "unknown"}`,
    ],
  });

  sections.push({
    title: "What this chart cannot answer",
    body: `This reading cannot name the person, the place or the date. It cannot tell you whether a specific decision is right, and it is not medical, legal or financial advice. What it can do is tell you which department of your life is carrying the question, which planet is doing the work, and when the sky next presses on it.`,
    cites: [`Chart computed for ${chart.metadata.utcTimestamp}`],
    limit: true,
  });

  return sections;
}

export function westernNoTimeSections(chart: BirthChartResult, topic: Topic): ReadingSection[] {
  const [planetA, planetB] = topic.planets;
  const sunPos = planetLine(chart, "Sun");
  const moonPos = planetLine(chart, "Moon");

  return [
    {
      title: "What a date alone can say",
      body: `Your [[sun-sign|Sun]] is in ${chart.sunSign}${sunPos ? ` at ${sunPos.degreeInSign}°` : ""} and your [[moon-sign|Moon]] is in ${chart.moonSign}${moonPos ? ` at ${moonPos.degreeInSign}°, read at midday` : ""}. For ${topic.label.toLowerCase()} that means the matter runs on ${SIGN_READING[chart.sunSign].core}, with ${chart.moonSign} underneath: ${SIGN_READING[chart.moonSign].inMatter}.`,
      cites: [
        `Sun: ${chart.sunSign}${sunPos ? ` ${sunPos.degreeInSign}°` : ""}`,
        `Moon: ${chart.moonSign}${moonPos ? ` ${moonPos.degreeInSign}° at midday` : ""}`,
        "No birth time: houses and ascendant not cast",
      ],
    },
    {
      title: `The planets this question is read through`,
      body: `${planetA} sits in ${signOf(chart, planetA)} and ${planetB} in ${signOf(chart, planetB)}. Read by sign only, ${planetA} says the answer arrives through ${SIGN_READING[signOf(chart, planetA)].inMatter}, and ${planetB} adds ${SIGN_READING[signOf(chart, planetB)].inMatter}.`,
      cites: [`${planetA}: ${signOf(chart, planetA)}`, `${planetB}: ${signOf(chart, planetB)}`],
    },
    {
      title: "Why there are no houses here",
      body: `A [[house]] is measured from the [[ascendant]], and the ascendant is the degree rising on the eastern horizon at the minute you were born. It changes sign about every two hours. Without a time, any house would be a guess, and a guessed house would silently change which area of life this reading is about. So this reading stops at what a date can support.`,
      cites: ["Ascendant not cast", "Houses not cast"],
      limit: true,
    },
    {
      title: "What the Sun sign does say about this question",
      body: `${chart.sunSign} is a real placement, not a placeholder. It describes the drive behind the question: ${SIGN_READING[chart.sunSign].core}. For ${topic.label.toLowerCase()} that usually shows up as ${SIGN_READING[chart.sunSign].inMatter}.`,
      cites: [`Sun: ${chart.sunSign}`],
    },
    {
      title: "What the Moon sign adds",
      body: `The [[moon-sign|Moon]] in ${chart.moonSign} describes what you need in order to feel safe in this matter, which is often not the same as what you are chasing. Here: ${SIGN_READING[chart.moonSign].inMatter}. The exact degree is unknown without a time, so read this as the sign rather than the degree.`,
      cites: [`Moon: ${chart.moonSign}`],
    },
    {
      title: "What to add, and what it unlocks",
      body: `A birth time, even one from a family member or a birth certificate, turns this into a full reading: an [[ascendant]], twelve [[house|houses]], a [[ruler]] for this question and real timing. Until then this is an honest partial answer rather than a whole one.`,
      cites: ["Missing: birth time", "Needed for: ascendant, houses, timing"],
      limit: true,
    },
  ];
}

function toneOf(tone: "supportive" | "testing" | "intense"): string {
  if (tone === "supportive") return "an opening: what you put in during this transit tends to come back";
  if (tone === "testing") return "friction: the same question is being pressed until you answer it plainly";
  return "concentration: this matter is louder than usual right now";
}

function describeAspect(aspect: string, a: string, b: string): string {
  switch (aspect) {
    case "Conjunction":
      return `A [[conjunction]] merges them, so ${a} and ${b} cannot be felt separately: whatever ${a} does, ${b} does it with.`;
    case "Trine":
      return `A [[trine]] lets them cooperate, which reads as natural talent in this area and the risk of never having to work at it.`;
    case "Square":
      return `A [[square]] sets them against each other, which reads as friction that keeps forcing the question back open until you act.`;
    case "Opposition":
      return `An [[opposition]] puts them face to face, which usually shows up as a pull between two needs, or between you and another person.`;
    default:
      return `A [[sextile]] gives them a workable link, read as a skill you have to choose to use rather than something automatic.`;
  }
}

function dateText(d: Date): string {
  return d.toISOString().slice(0, 10);
}
