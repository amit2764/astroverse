import type { BirthChartResult } from "@/lib/astrology/types";

/** The twelve signs in the order the card counts them, 0 = Aries. */
const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

/** The two letters a house can hold on a card that is read at phone size. */
const MARKS: Record<string, string> = {
  Sun: "Su", Moon: "Mo", Mercury: "Me", Venus: "Ve", Mars: "Ma",
  Jupiter: "Ju", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke",
};

/** Only the seven the card can name stay on it: an outer planet would be a mark nobody
 *  reads, and the kundli itself is cast from the seven. */
const DRAWN = new Set(["Su", "Mo", "Me", "Ve", "Ma", "Ju", "Sa", "Ra", "Ke"]);

/**
 * The card for one chart, built from the chart itself and not from the day.
 *
 * Every card is generated per reading, so the ascendant, the Moon and each planet's sign
 * come from the birth data the reading was cast for. A chart without a birth time has no
 * ascendant, and a kundli with no first house would be a drawing of nothing, so that chart
 * gets no card rather than a wrong one.
 */
export function cardUrl({
  chart,
  name,
}: {
  chart: BirthChartResult | null;
  name?: string | null;
}): string | null {
  if (!chart) return null;
  const asc = chart.ascendantSign ? SIGNS.indexOf(chart.ascendantSign) : -1;
  if (asc < 0) return null;

  const planets = chart.planets
    .map((position) => {
      const mark = MARKS[position.planet];
      const sign = SIGNS.indexOf(position.sign);
      if (!mark || !DRAWN.has(mark) || sign < 0) return null;
      return `${mark}:${sign}`;
    })
    .filter((entry): entry is string => entry !== null);

  // The Moon is named from the same position that places Mo in a house, so the headline and
  // the chart cannot come from two different readings of the chart.
  const moon = SIGNS.find((sign) => sign === chart.planets.find((p) => p.planet === "Moon")?.sign);

  const params = new URLSearchParams({ v: "a" });
  if (name) params.set("n", name);
  if (moon) params.set("m", moon);
  params.set("asc", String(asc));
  if (planets.length) params.set("p", planets.join(","));
  return `/api/share/card?${params.toString()}`;
}
