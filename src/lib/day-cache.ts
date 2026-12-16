/** The day's reading for one chart does not change during the day, so it is
 *  kept on the device and drawn by the document itself on the next open. The
 *  key carries the birth details, so a changed profile can never show the
 *  previous chart's answer. */
const KEY = "astroverse.day.v1";

export interface CachedDay {
  key: string;
  headline: string;
  summary: string;
  decisions: Array<{ question: string; verdict: string }>;
}

export function dayKey(profile: {
  date?: string;
  time?: string | null;
  place?: { latitude: number; longitude: number } | null;
}): string {
  const today = new Date().toISOString().slice(0, 10);
  const lat = profile.place ? Number(profile.place.latitude).toFixed(4) : "";
  const lon = profile.place ? Number(profile.place.longitude).toFixed(4) : "";
  return [today, profile.date ?? "", profile.time ?? "", lat, lon].join("|");
}

export function writeDayCache(
  profile: Parameters<typeof dayKey>[0],
  data: {
    today: { headline: string; summary: string };
    decisions?: Array<{ question: string; verdict: string }>;
  }
): void {
  try {
    const payload: CachedDay = {
      key: dayKey(profile),
      headline: data.today.headline,
      summary: data.today.summary,
      decisions: (data.decisions ?? []).map((d) => ({ question: d.question, verdict: d.verdict })),
    };
    window.localStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    /* Blocked storage just means the next open waits as it does today. */
  }
}

export function clearDayCache(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* Nothing to clear. */
  }
}
