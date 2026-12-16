import re

p = "src/lib/systems/content-vedic.ts"
s = open(p).read()

s = s.replace('''} from "./lore";''', '''} from "./lore";
import { sadeSatiPeriods } from "@/lib/astrology/sadesati";
import { transitHits } from "@/lib/astrology/timing";
import * as Astronomy from "astronomy-engine";''', 1)

helpers = '''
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
  const points: Array<{ name: string; longitude: number }> = [];
  if (sidereal.houses.length === 12) {
    points.push({ name: `${wordOrdinal(topic.houses[0])} house cusp`, longitude: sidereal.houses[topic.houses[0] - 1] });
    points.push({ name: "ascendant", longitude: sidereal.houses[0] });
  }
  const moon = sidereal.planets.find((p) => p.planet === "Moon");
  if (moon) points.push({ name: "Moon", longitude: moon.longitude });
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
  const today = now.toISOString().slice(0, 10);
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

'''
s = s.replace("export function vedicSections(", helpers + "export function vedicSections(", 1)

new_sections = '''  const benefics = beneficHits(sidereal, topic, now, 24);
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
        }\\n\\nOver the next two years the passages to these points are: ${benefics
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
      body: `Saturn is transiting ${sadeSati.sign}, which is the ${sadeSati.phase === "rising" ? "twelfth" : sadeSati.phase === "peak" ? "same" : "second"} sign from your natal Moon, so you are in the ${sadeSati.phase} phase of [[sade-sati]]. In plain terms, ${SADE_SATI_PLAIN[sadeSati.phase]}.\\n\\nThis phase runs to ${dateText(sadeSati.end)}, and the whole seven-and-a-half-year passage ends on ${dateText(sadeSati.periodEnd)}. Sade Sati is read as pressure on the Moon's matters, not as misfortune, and it does not decide the outcome of any single question.`,
      cites: [
        `Saturn transiting ${sadeSati.sign}`,
        `Phase: ${sadeSati.phase}, ${sadeSati.start} to ${sadeSati.end}`,
        `Passage ends: ${sadeSati.periodEnd}`,
      ],
    });
  }

  sections.push({
    title: "What would change this reading",'''

s = s.replace('''  sections.push({
    title: "What would change this reading",''', new_sections, 1)

open(p, "w").write(s)
print("patched content-vedic")
