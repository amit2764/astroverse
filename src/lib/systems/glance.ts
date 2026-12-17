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

/** What a strong planet gives him, and where it shows in ordinary life. The title
 *  is the label; the body has to say something the label has not already said. */
const TRAIT: Record<string, { title: string; body: string }> = {
  Sun: {
    title: "You take charge",
    body: "Decisions come to you by default, and people wait for your read before they move. The cost is that a room will follow you somewhere you did not mean to lead it.",
  },
  Moon: {
    title: "You read the room",
    body: "You notice what a room is feeling before anyone names it, so people bring you the things they cannot say out loud. It also means a bad mood lands on you before it lands on anyone else.",
  },
  Mars: {
    title: "You push through",
    body: "Where other people stall, you keep going, and the hard conversation costs you less than it costs the person across from you.",
  },
  Mercury: {
    title: "You find the words",
    body: "You can explain a complicated thing so that it lands, which is why you end up writing the summary everyone else signs.",
  },
  Jupiter: {
    title: "You see the bigger picture",
    body: "You see the version of a situation that is two steps ahead, which is a gift until the present moment needs you in it.",
  },
  Venus: {
    title: "You draw people in",
    body: "People warm to you quickly, and that warmth opens doors an argument would not. It also makes it easy to mistake being liked for being agreed with.",
  },
  Saturn: {
    title: "You build to last",
    body: "You finish things slowly and they stay finished, which is rarer than it sounds and worth more than it looks.",
  },
};

/** What each flagged pattern actually does in a life, in plain words. The name
 *  itself never appears on the face. */
const PATTERN: Record<string, { title: string; body: string }> = {
  "Mangal dosha (manglik)": {
    title: "Friction arrives fast",
    body: "Arguments start before either side has decided to have one, and the people closest to you feel it first. Saying the thing a day later usually costs less than saying it now.",
  },
  "Kaal sarp dosha": {
    title: "One thing at a time",
    body: "You tend to run one long, consuming thing at a time and only see its shape once it is over. Naming the obsession while you are inside it is the way through.",
  },
  "Sade sati": {
    title: "A long carry",
    body: "A stretch that asks you to carry more than your share, and it is about endurance rather than loss. What you build here is slow and it stays.",
  },
  "Grahan dosha": {
    title: "You can lose the thread",
    body: "A stronger presence in the room can pull you off what you actually wanted. Decide before you walk in, not while you are there.",
  },
  "Guru chandala dosha": {
    title: "You promise big",
    body: "You talk yourself into a larger promise than you meant to make, and then live inside it. Give yourself a night before you agree to anything that sounds exciting.",
  },
  "Angarak dosha": {
    title: "Nerve and impatience together",
    body: "The thing you force is often the thing that needed another week. The energy is real; the timing is what to watch.",
  },
  "Shrapit dosha": {
    title: "Old business returns",
    body: "Unfinished business keeps coming back in new clothes, usually through the same kind of person. Finishing it once is cheaper than meeting it again.",
  },
  "Kemadruma dosha": {
    title: "You carry it alone",
    body: "The support you need is not always there when you need it, so you learned to do without asking. Asking earlier is the correction.",
  },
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
const KOOTA_PLAIN: Record<string, { good: KootaFace; caution: KootaFace }> = {
  Varna: {
    good: {
      title: "You want the same kind of life",
      body: "You are aiming at the same sort of life: the same pace, the same idea of what a good year looks like.",
    },
    caution: {
      title: "You want different lives",
      body: "One of you wants a quiet, rooted setup and the other wants movement, and the argument about where to live is really this one.",
    },
  },
  Vashya: {
    good: {
      title: "You give way to each other easily",
      body: "Neither of you needs to win the small decisions, so the day to day runs without a scoreboard.",
    },
    caution: {
      title: "You both want to lead",
      body: "The small decisions turn into a test of who decides, and the cost shows up in things that should be trivial.",
    },
  },
  Tara: {
    good: {
      title: "Your timing suits each other",
      body: "When one of you is ready to move, the other usually is too, so plans get made instead of negotiated.",
    },
    caution: {
      title: "Your timing runs against each other",
      body: "One of you is ready to move while the other is still deciding, and the gap reads as being held back.",
    },
  },
  Yoni: {
    good: {
      title: "You are physically at ease together",
      body: "The physical side of this is easy rather than effortful, which carries more of a relationship than people admit.",
    },
    caution: {
      title: "Your instincts do not match",
      body: "Your instincts about touch and pace differ, so the physical side needs saying out loud rather than assuming.",
    },
  },
  "Graha Maitri": {
    good: {
      title: "You think the same way",
      body: "You reach the same conclusion by similar routes, so you rarely have to translate yourself.",
    },
    caution: {
      title: "You think past each other",
      body: "You start from the same facts and land somewhere else, so explain the reasoning rather than only the answer.",
    },
  },
  Gana: {
    good: {
      title: "Your temperaments sit well together",
      body: "You handle a bad day in similar ways, so neither of you has to guess what the other needs.",
    },
    caution: {
      title: "Your temperaments pull apart",
      body: "One of you talks a bad day out and the other goes quiet, and the mismatch reads as coldness on both sides.",
    },
  },
  Bhakoot: {
    good: {
      title: "You want the same things from a home",
      body: "You picture the same kind of household, which is why the practical decisions stop being arguments.",
    },
    caution: {
      title: "You want different things from a home",
      body: "One of you is building for a family and the other for freedom, and it shows in where you live and how you spend.",
    },
  },
  Nadi: {
    good: {
      title: "Your health and habits agree",
      body: "You sleep, eat and recover on similar rhythms, so living together is unlikely to grind either of you down.",
    },
    caution: {
      title: "Your habits wear on each other",
      body: "Your routines pull against each other, so decide the household rhythms out loud instead of letting them settle by default.",
    },
  },
};

interface KootaFace {
  title: string;
  body: string;
}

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
    const trait = TRAIT[s.planet];
    // Where the planet sits changes how it reads, so the sign of it is added to
    // the plain line rather than left in the panel.
    const where = planet
      ? [
          /exalt/i.test(planet.dignity) ? "It is exalted here, which is as strong as this gets." : "",
          /own/i.test(planet.dignity) ? "It is in its own sign, so nothing is diluting it." : "",
          planet.house === 1 ? "It is the first thing people meet in you." : "",
          planet.house === 4 ? "It shows most at home." : "",
          planet.house === 7 ? "It shows most in your close relationships." : "",
          planet.house === 10 ? "It shows most in your work." : "",
        ]
          .filter(Boolean)
          .join(" ")
      : "";
    return {
      title: trait?.title ?? "A strength to lean on",
      pill: "Strength",
      tone: "good" as const,
      plain: `${trait?.body ?? "This is one of the stronger parts of the chart."}${where ? ` ${where}` : ""}`,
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
    .map((d) => {
      // The pattern's own name is jargon, so it stays in the panel with its rule.
      const plain = PATTERN[d.name] ?? "This one adds a cost to something you do often, and knowing which moment it shows up in is most of the work.";
      return {
        title: plain.title,
        pill: "Watch",
        tone: "caution" as const,
        plain: plain.body,
        facts: [`${d.name} is present in the chart.`, d.rule, d.detail],
      };
    });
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
    const plain =
      KOOTA_PLAIN[k.name]?.[good ? "good" : "caution"] ?? {
        title: "One of the parts that fit",
        body: "This part of the match scored where it needed to, so it is not the thing to spend your attention on.",
      };
    return {
      title: plain.title,
      pill: good ? "Strength" : "Watch",
      tone: good ? "good" : "caution",
      plain: plain.body,
      facts: [`${k.name} scored ${k.score} of ${k.max}. ${k.rule} ${k.detail}`],
    };
  };
  const strengths = ranked.filter((k) => k.score > 0).slice(0, 2).map((k) => face(k, true));
  const strengthsKeys = new Set(ranked.filter((k) => k.score > 0).slice(0, 2).map((k) => k.name));
  const watches = ranked
    .slice()
    .reverse()
    .filter((k) => k.ratio < 1 && !strengthsKeys.has(k.name))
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
