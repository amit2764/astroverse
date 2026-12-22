import type { SystemId } from "@/lib/systems/catalog";

/**
 * What a method needs from the chart before it can say anything worth reading.
 *
 * Nothing here refuses to run. A reader who does not know their birth time still gets a
 * reading, and the methods that work without it work. This says which methods come out
 * thinner without a field, so the screen can name what is missing and offer to add it
 * instead of printing one sentence that is true of every failure at once.
 *
 * A birth date and a birthplace are already required before any chart exists, so the only
 * field a saved profile can be missing is the time.
 */
export type ChartNeed = "birthTime";

/** The methods that place something in a house, and so cannot be cast without a birth time. */
const NEEDS: Partial<Record<SystemId, ChartNeed[]>> = {
  transits: ["birthTime"],
  progressions: ["birthTime"],
  solarReturn: ["birthTime"],
  kp: ["birthTime"],
  jaimini: ["birthTime"],
};

/** What the birth time is for, in the method's own terms. */
const WHY: Partial<Record<SystemId, string>> = {
  transits: "to calculate house cusps",
  progressions: "to place the progressed chart in houses",
  solarReturn: "to place the return chart in houses",
  kp: "to place the sub-lords in houses",
  jaimini: "to read the chara karakas against the houses",
};

export function missingNeeds(
  system: SystemId,
  birth: { birthTime: string | null; birthTimeUnknown: boolean } | null,
): ChartNeed[] {
  if (!birth) return [];
  if (birth.birthTimeUnknown || !birth.birthTime) return NEEDS[system] ?? [];
  return [];
}

/** One line naming the field and what it is for. */
export function needLine(system: SystemId, label: string, needs: ChartNeed[]): string {
  if (!needs.length) return "";
  const why = WHY[system] ?? "to place the chart in houses";
  return `${label} needs your birth time and birthplace ${why}.`;
}
