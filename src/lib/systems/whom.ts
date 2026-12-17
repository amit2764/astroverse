// Who the seventh house describes.
//
// The question people actually ask is "when, and whom". The timing half is the
// window each method computes. This file is the other half: it reads the partner
// out of the chart rather than out of a sentence written once for everyone.
//
// What is computed here is the selection: which sign the seventh house falls in,
// which house its lord occupies, which sign Venus is in, and what the navamsa
// (D9) does to the seventh. The words attached to each of those are the
// tradition's standard meaning for that sign or house, written once and used for
// every chart that lands on it. Nothing in this file is keyed by topic, so the
// same question read two ways cannot produce the same sentence: the Vedic chart
// reads sidereal signs and the D9, the Western chart reads tropical signs and the
// ruler's placement, and those are different facts about the same person.

import type { BirthChartResult } from "@/lib/astrology/types";
import { navamsaSign } from "@/lib/astrology/kundli";
import { RULERS, SIGNS, houseSign, ordinal, signOf, wordOrdinal } from "./lore";

/** How the partner comes across, read from the sign on the seventh house. */
const MANNER: Record<string, string> = {
  Aries: "direct and quick to move, and they say what they want before they are asked",
  Taurus: "steady and unhurried, and they would rather build something than describe it",
  Gemini: "talkative and curious, and they need a conversation before they trust anything",
  Cancer: "protective and family-minded, and they remember exactly how you treated them early on",
  Leo: "warm and proud, and they need to be seen choosing you rather than being chosen",
  Virgo: "careful and practical, and they show care by fixing things rather than saying them",
  Libra: "fair-minded and social, and they weigh a decision out loud before they make it",
  Scorpio: "private and intense, and they test before they commit",
  Sagittarius: "frank and restless, and they want a life that keeps moving rather than a settled routine",
  Capricorn: "serious and long-sighted, and they commit slowly and then do not drift",
  Aquarius: "independent and unconventional, and they keep their own circle separate",
  Pisces: "gentle and imaginative, and they take on the mood of the room",
};

/** Where the connection comes from, read from the house the seventh lord occupies. */
const MEETING: Record<number, string> = {
  1: "You meet them through something that puts you in front of people on your own account, not through a set-up.",
  2: "The connection grows out of money or family ground: a family circle, or work you are paid for.",
  3: "They come through a sibling, a neighbour or a short trip rather than through a plan.",
  4: "They come through home ground: family, your own town, or a property matter.",
  5: "They come through something you do for pleasure: a class, a hobby, or children.",
  6: "They come through work, service, or a problem you are both already dealing with.",
  7: "They come through partnership itself: a business contact, a contract, or an introduction made as an equal.",
  8: "They come through something shared and private: money held jointly, a family crisis, or a piece of research.",
  9: "They come through study, travel or a teacher, and often from further away than your own circle.",
  10: "They come through your work and your reputation: someone who knows what you do before they know you.",
  11: "They come through friends, a group, or a network you already belong to.",
  12: "They come through a quiet place: a hospital, a retreat, or something you do alone.",
};

/** The same twelve settings, said the way the Western chart says them. */
const MEETING_WESTERN: Record<number, string> = {
  1: "You meet them in your own element, somewhere you are the one being looked at.",
  2: "The tie forms over money or family: what you earn, or the people you come from.",
  3: "They arrive through a sibling, a neighbour or a journey short enough to be casual.",
  4: "The ground is home: family, the town you come from, or a question of property.",
  5: "They turn up through pleasure rather than duty: a class, a game, or children.",
  6: "The setting is work or service, a place where you are both dealing with the same problem.",
  7: "You meet as equals, through a contract, a partnership or someone who introduces you as a peer.",
  8: "The bond starts in something private and shared: money held together, a crisis, or research.",
  9: "They come from study, distance or a teacher, and usually from outside your own circle.",
  10: "The introduction comes through your work and what you are known for.",
  11: "Friends or a group you already belong to bring them.",
  12: "The meeting is quiet: a hospital, a retreat, or a place you go alone.",
};

/** The condition the seventh's ruler is in, said the way the Western chart says it: what
 *  it is like to be on the receiving end of them, rather than what they are like. */
const CONDITION: Record<string, string> = {
  Aries: "with them you will never have to guess where you stand for long",
  Taurus: "with them the affection shows up as things done, not things said",
  Gemini: "with them the talk comes first and the commitment follows the talk",
  Cancer: "with them you are looked after before you are asked anything",
  Leo: "with them you are either chosen in public or not chosen at all",
  Virgo: "with them care arrives as small corrections rather than declarations",
  Libra: "with them nothing is settled until it has been discussed twice",
  Scorpio: "with them you will be known further than you meant to be",
  Sagittarius: "with them the plan can change by morning and the loyalty will not",
  Capricorn: "with them the promise is slow, plain and kept",
  Aquarius: "with them there is a door in them you will not be given the key to",
  Pisces: "with them the mood of the room decides the evening",
};

/** What Venus in a sign wants from a partner, read from Venus's own sign. */
const VENUS_WANTS: Record<string, string> = {
  Aries: "They want someone who moves first and does not leave them waiting for a decision.",
  Taurus: "They want steadiness, touch, and a life that is not constantly renegotiated.",
  Gemini: "They want conversation that does not run out.",
  Cancer: "They want to be looked after, and to look after.",
  Leo: "They want to be admired openly rather than quietly.",
  Virgo: "They want small exact proofs of care rather than grand ones.",
  Libra: "They want fairness and beauty in equal measure, and they hate being rushed.",
  Scorpio: "They want total honesty and a loyalty that has been tested rather than assumed.",
  Sagittarius: "They want freedom inside the commitment, not instead of it.",
  Capricorn: "They want someone serious about the long term, with something of their own.",
  Aquarius: "They want friendship first and no possessiveness.",
  Pisces: "They want tenderness and room to be impractical.",
};

/** What the partner is like once the door is shut, read from the navamsa (D9). */
const D9_NATURE: Record<string, string> = {
  Aries: "Underneath, they are quick to anger and quick to forgive.",
  Taurus: "Underneath, they are slow to move and hard to shift once settled.",
  Gemini: "Underneath, they are restless and easily bored.",
  Cancer: "Underneath, they cling when they are frightened.",
  Leo: "Underneath, they are generous and need the credit for it.",
  Virgo: "Underneath, they are critical about small things.",
  Libra: "Underneath, they avoid a fight to a fault.",
  Scorpio: "Underneath, they are capable of a long grudge.",
  Sagittarius: "Underneath, they are honest to the point of bluntness.",
  Capricorn: "Underneath, they are dutiful and withholding.",
  Aquarius: "Underneath, they go detached under pressure.",
  Pisces: "Underneath, they escape when it gets heavy.",
};

export interface PartnerAnswer {
  /** One paragraph: the traits, in plain words. */
  text: string;
  /** The facts it was read from, for the basis line. */
  cites: string[];
  /** The short clause the basis line uses. */
  because: string;
}

const signAt = (longitude: number) => SIGNS[Math.floor((((longitude % 360) + 360) % 360) / 30) % 12];

/**
 * The partner, from the sidereal chart: the seventh sign, the house its lord sits
 * in, and the navamsa of the seventh cusp.
 */
export function vedicPartner(chart: BirthChartResult): PartnerAnswer | null {
  if (chart.houses.length !== 12) return null;
  const seventh = houseSign(chart, 7);
  const lord = RULERS[seventh];
  const lordPos = chart.planets.find((p) => p.planet === lord);
  const lordHouse = lordPos?.house ?? null;
  const d9 = navamsaSign(chart.houses[6]);
  const manner = MANNER[seventh];
  const meeting = lordHouse ? MEETING[lordHouse] : null;
  const inner = D9_NATURE[d9];
  if (!manner || !inner) return null;
  // The navamsa leads, because it is the Vedic chart's own second reading of the
  // seventh; the seventh sign closes.
  const text = [
    inner,
    meeting ?? `The seventh lord is ${lord}, and where it sits is what decides the setting.`,
    `Outwardly they are ${manner}.`,
  ].join(" ");
  return {
    text,
    cites: [
      `Seventh house in ${seventh} (sidereal)`,
      `${lord}, its lord, in ${lordHouse ? `the ${wordOrdinal(lordHouse)} house` : "an unplaced sign"}`,
      `Navamsa (D9) of the seventh cusp: ${d9}`,
    ],
    because: `the seventh falls in ${seventh}, its lord ${lord} sits in ${lordHouse ? `the ${wordOrdinal(lordHouse)}` : "an unplaced sign"}, and the D9 puts it in ${d9}`,
  };
}

/**
 * The partner, from the tropical chart: the seventh sign, the house its ruler
 * occupies, and what Venus in its own sign wants.
 */
export function westernPartner(chart: BirthChartResult): PartnerAnswer | null {
  const seventh = houseSign(chart, 7);
  const ruler = RULERS[seventh];
  const rulerPos = chart.planets.find((p) => p.planet === ruler);
  const rulerHouse = rulerPos?.house ?? null;
  const venusSign = signOf(chart, "Venus");
  // The manner is read from the sign the ruler is in, not from the seventh sign itself:
  // the planet that carries the matter is what the Western tradition calls its condition.
  const manner = MANNER[signOf(chart, ruler)];
  const wants = VENUS_WANTS[venusSign];
  if (!manner || !wants) return null;
  // Venus leads, because Venus is what the Western chart reads first for attraction;
  // the ruler's sign closes.
  const westernMeeting = rulerHouse ? MEETING_WESTERN[rulerHouse] : null;
  const text = [
    wants,
    westernMeeting ?? `Its ruler ${ruler} is in ${venusSign}, and that placement decides the setting.`,
    CONDITION[signOf(chart, ruler)]
      ? `${CONDITION[signOf(chart, ruler)].charAt(0).toUpperCase()}${CONDITION[signOf(chart, ruler)].slice(1)}.`
      : `Its ruler ${ruler} is in ${signOf(chart, ruler)}.`,
  ].join(" ");
  return {
    text,
    cites: [
      `Seventh house in ${seventh} (tropical)`,
      `${ruler}, its ruler, in ${rulerHouse ? `the ${ordinal(rulerHouse)} house` : "an unplaced sign"}`,
      `Venus in ${venusSign}`,
    ],
    because: `the seventh falls in ${seventh}, its ruler ${ruler} is in ${signOf(chart, ruler)} in ${rulerHouse ? `the ${ordinal(rulerHouse)}` : "an unplaced sign"}, and Venus is in ${venusSign}`,
  };
}

/** The seventh cusp's sign, for the timing label. */
export function seventhSign(chart: BirthChartResult, sidereal: boolean): string | null {
  if (chart.houses.length !== 12) return null;
  return sidereal ? houseSign(chart, 7) : signAt(chart.houses[6]);
}
