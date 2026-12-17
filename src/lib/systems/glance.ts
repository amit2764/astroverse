import type { BirthChartResult } from "@/lib/astrology/types";
import type { Kundli, KundliPlanet } from "@/lib/astrology/kundli";
import type { MatchResult } from "@/lib/astrology/match";
import type { DashaPeriod } from "@/lib/systems/lore";

/** The At a Glance layer: three plain cards for the kundli and the two faces of a
 *  match, each derived from the numbers the panel behind it prints. Nothing here
 *  invents a fact; every sentence is a reading of a computed value. */

export interface GlanceCard {
  title: string;
  pill?: string;
  tone: "good" | "caution" | "steady";
  plain: string;
  facts: string[];
}

export interface KundliGlance {
  strengths: GlanceCard[];
  phase: GlanceCard;
  challenges: GlanceCard[];
}

export interface MatchGlance {
  strengths: GlanceCard[];
  watches: GlanceCard[];
  synastry: GlanceCard;
}

/** The four word heading for each strength, kept short enough to sit on a card. */
const TRAIT_TITLE: Record<string, string> = {
  Sun: "You take charge",
  Moon: "You read the room",
  Mars: "You push through",
  Mercury: "You find the words",
  Jupiter: "You see the bigger picture",
  Venus: "You draw people in",
  Saturn: "You build to last",
};

/** What a strong planet actually gives a person, in plain words. */
const TRAIT: Record<string, string> = {
  Sun: "You take charge without needing permission",
  Moon: "You read a room before anyone speaks",
  Mars: "You push through where other people stall",
  Mercury: "You find the words and the plan at the same time",
  Jupiter: "You see the bigger version of a situation",
  Venus: "You make people want to be on your side",
  Saturn: "You build things that outlast the mood you built them in",
};

/** What a chapter under each planet is about, in plain words. */
const CHAPTER: Record<string, string> = {
  Sun: "standing on your own and being seen for it",
  Moon: "home, mood and the people you belong to",
  Mars: "effort, nerve and fighting for something",
  Mercury: "work, words and the deals you make",
  Jupiter: "growth, learning and asking for more",
  Venus: "money, comfort and the people you love",
  Saturn: "duty, limits and building something slow",
  Rahu: "an appetite that pulls you somewhere new",
  Ketu: "letting go of what has already finished",
};

/** What a weak koota actually means between two people, in plain words. */
const KOOTA_PLAIN: Record<string, { good: string; caution: string }> = {
  Varna: { good: "You want the same kind of life", caution: "You want different kinds of life" },
  Vashya: { good: "You give way to each other easily", caution: "You both want to lead" },
  Tara: { good: "Your timing suits each other", caution: "Your timing runs against each other" },
  Yoni: { good: "You are physically at ease together", caution: "Your instincts do not match" },
  "Graha Maitri": { good: "You think the same way", caution: "You think past each other" },
  Gana: { good: "Your temperaments sit well together", caution: "Your temperaments pull apart" },
  Bhakoot: { good: "You want the same things from a home", caution: "You want different things from a home" },
  Nadi: { good: "Your health and habits agree", caution: "Your habits wear on each other" },
};

const clean = (planet: KundliPlanet) =>
  `${planet.planet} in ${planet.sign} ${planet.degree.toFixed(2)}°, ${planet.dignity}, ${planet.house ? `house ${planet.house}` : "house unknown"}, ${planet.nakshatra} pada ${planet.pada}${planet.retrograde ? ", retrograde" : ""}`;

/** Core strengths, the chapter he is in, and what is actively working against him. */
export function kundliGlance(
  kundli: Kundli,
  dasha: DashaPeriod[],
  now: Date
): KundliGlance {
  const strong = kundli.strength.slice(0, 3);
  const strengths: GlanceCard[] = strong.slice(0, 2).map((s) => {
    const planet = kundli.planets.find((p) => p.planet === s.planet);
    return {
      title: TRAIT_TITLE[s.planet] ?? "A strength to lean on",
      pill: "Strength",
      tone: "good" as const,
      plain: `${TRAIT[s.planet] ?? `${s.planet} is strong in your chart`}. It is the part of the chart you can lean on.`,
      facts: [
        ...(planet ? [clean(planet)] : []),
        `Strength ${s.total} of ${s.max}: natural ${s.naisargika}, exaltation ${s.uchcha}, directional ${s.dig ?? "not placed"}. Three of the six shadbala components are computed, so this is a partial strength, not shadbala.`,
      ],
    };
  });

  const at = now.toISOString().slice(0, 10);
  const current = dasha.find((d) => d.startsAt <= at && d.endsAt >= at) ?? dasha[0];
  const phase: GlanceCard = {
    title: "The chapter you are in",
    pill: current ? "Now" : "Unknown",
    tone: "steady",
    plain: current
      ? `This is a chapter about ${CHAPTER[current.lord] ?? "a change of ground"}, and it runs to ${current.endsAt.slice(0, 4)}.`
      : "The chapter cannot be read without a birth time.",
    facts: current
      ? [
          `${current.lord} mahadasha, ${current.startsAt} to ${current.endsAt}, ${current.years} years long with ${current.elapsedYears.toFixed(1)} elapsed.`,
          `Counted from the Moon at ${kundli.planets.find((p) => p.planet === "Moon")?.nakshatra ?? "an unknown nakshatra"}, which is where the dasha sequence starts.`,
        ]
      : ["No dasha sequence could be built from the chart as entered."],
  };

  const challenges: GlanceCard[] = kundli.doshas
    .filter((d) => d.present)
    .slice(0, 2)
    .map((d) => ({
      // The pattern's own name is jargon, so it lives in the panel with its rule.
      title: "One pattern to work with",
      pill: "Watch",
      tone: "caution" as const,
      plain: "One pattern in the chart works against you. It is something to work with rather than a verdict.",
      facts: [`${d.name} is present.`, d.rule, d.detail],
    }));
  if (kundli.sadeSati.active) {
    const active = kundli.sadeSati.active;
    challenges.push({
      title: "A slow stretch",
      pill: "Watch",
      tone: "caution",
      plain: "A long, slow stretch is running, and it is about carrying weight rather than about losing things.",
      facts: [
        `Sade sati is active from ${String(active.start).slice(0, 10)} to ${String(active.end).slice(0, 10)}, with the Moon transiting ${kundli.sadeSati.signs.join(", ")}.`,
      ],
    });
  }
  if (!challenges.length) {
    challenges.push({
      title: "Nothing is flagged",
      pill: "Clear",
      tone: "steady",
      plain: "None of the patterns the chart is checked for is active in your chart right now.",
      facts: [
        `Checked: ${kundli.doshas.map((d) => d.name).join(", ")}. None present, and no sade sati period is running.`,
      ],
    });
  }

  return { strengths, phase, challenges };
}

/** The closest contacts between the two charts, with the orb each one holds. */
function synastry(a: BirthChartResult, b: BirthChartResult): string[] {
  const points = ["Sun", "Moon", "Venus", "Mars", "Jupiter", "Saturn"];
  const aspects: { angle: number; name: string; orb: number }[] = [
    { angle: 0, name: "conjunct", orb: 8 },
    { angle: 60, name: "sextile", orb: 4 },
    { angle: 90, name: "square", orb: 6 },
    { angle: 120, name: "trine", orb: 6 },
    { angle: 180, name: "opposite", orb: 8 },
  ];
  const out: string[] = [];
  for (const pa of points) {
    const one = a.planets.find((p) => p.planet === pa);
    if (!one) continue;
    for (const pb of points) {
      const two = b.planets.find((p) => p.planet === pb);
      if (!two) continue;
      let gap = Math.abs(one.longitude - two.longitude);
      if (gap > 180) gap = 360 - gap;
      for (const aspect of aspects) {
        const orb = Math.abs(gap - aspect.angle);
        if (orb <= aspect.orb) {
          out.push(
            `Your ${pa} ${aspect.name} their ${pb} at ${gap.toFixed(1)}°, an orb of ${orb.toFixed(1)}° (allowed ${aspect.orb}°).`
          );
        }
      }
    }
  }
  return out.slice(0, 4);
}

/** Two things that work, two that need watching, and the cross-chart contacts. */
export function matchGlance(result: MatchResult, mine: BirthChartResult, theirs: BirthChartResult): MatchGlance {
  const ranked = result.kootas
    .map((k) => ({ ...k, ratio: k.max ? k.score / k.max : 0 }))
    .sort((x, y) => y.ratio - x.ratio || y.score - x.score);
  const face = (k: (typeof ranked)[number], good: boolean): GlanceCard => {
    const plain = KOOTA_PLAIN[k.name] ?? { good: "This one agrees", caution: "This one does not agree" };
    return {
      title: plain[good ? "good" : "caution"],
      pill: good ? "Strength" : "Watch",
      tone: good ? "good" : "caution",
      plain: `${plain[good ? "good" : "caution"]}. ${good ? "It is one of the parts that holds." : "It is one of the parts that takes work."}`,
      facts: [`${k.name} scored ${k.score} of ${k.max}. ${k.rule} ${k.detail}`],
    };
  };
  const strengths = ranked.filter((k) => k.score > 0).slice(0, 2).map((k) => face(k, true));
  const watches = ranked
    .slice()
    .reverse()
    .filter((k) => k.ratio < 1 && !strengths.some((s) => s.title === (KOOTA_PLAIN[k.name]?.good ?? "")))
    .slice(0, 2)
    .map((k) => face(k, false));
  const orbs = synastry(mine, theirs);
  return {
    strengths,
    watches,
    synastry: {
      title: "How the two charts meet",
      pill: "Orbs",
      tone: "steady",
      plain: orbs.length
        ? "The two charts make real contact, so the pull between you is not only on paper."
        : "The two charts make no tight contact, so what holds this is what you both decide to do.",
      facts: orbs.length ? orbs : ["No aspect between the two charts falls inside the orb allowed for it."],
    },
  };
}
