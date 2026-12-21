import type { Panchang } from "@/lib/astrology/panchang";

/**
 * The one line the bot sends each morning.
 *
 * Short on purpose: what the day is, and one thing worth knowing about it. It is the same
 * sky the app shows on first open, so the message and the app cannot disagree.
 */
export function dailyLine(panchang: Panchang, at: Date): string {
  const weekday = panchang.weekday || at.toLocaleDateString("en-IN", { weekday: "long", timeZone: "Asia/Kolkata" });
  const date = at.toLocaleDateString("en-IN", { day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
  const moon = `Moon in ${panchang.nakshatra.name}`;
  const tithi = `${panchang.tithi.paksha} ${panchang.tithi.name}`;
  const rahu = panchang.rahuKaal;
  const window = rahu ? ` · Rahu kaal ${rahu.start}-${rahu.end}` : "";
  return `${weekday}, ${date}\n${moon}, ${tithi}${window}.\n\nToday's reading is open.`;
}
