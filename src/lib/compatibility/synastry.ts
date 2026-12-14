import type { BirthChartResult } from "@/lib/astrology/types";

export interface CompatibilityReportData {
  system: "western" | "vedic";
  communicationThemes: string;
  emotionalCompatibility: string;
  strengths: string[];
  potentialFriction: string[];
  disclaimer: string;
}

export function computeCompatibility(
  chartA: BirthChartResult,
  chartB: BirthChartResult
): CompatibilityReportData {
  if (chartA.system !== chartB.system) {
    throw new Error("Cannot mix Western and Vedic charts in compatibility");
  }

  const system = chartA.system;
  const moonSame = chartA.moonSign === chartB.moonSign;

  return {
    system,
    communicationThemes: `Your ${chartA.sunSign} and ${chartB.sunSign} Suns bring complementary perspectives. Clear, patient dialogue helps bridge different pacing.`,
    emotionalCompatibility: moonSame
      ? `Sharing a ${chartA.moonSign} Moon creates immediate emotional recognition and shared instincts.`
      : `With ${chartA.moonSign} and ${chartB.moonSign} Moons, you process feelings differently—curiosity turns contrast into balance.`,
    strengths: [
      `Mutual respect between ${chartA.sunSign} and ${chartB.sunSign} core values`,
      `Distinct emotional rhythms (${chartA.moonSign} & ${chartB.moonSign}) that encourage growth`,
    ],
    potentialFriction: [
      "Different expectations around timing and decision-making",
      "Unspoken assumptions during stressful weeks",
    ],
    disclaimer:
      "Compatibility insights are for reflection and entertainment, not deterministic predictions.",
  };
}
