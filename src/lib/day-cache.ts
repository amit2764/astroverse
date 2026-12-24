import { appDayIso } from "@/lib/app-day";

/** The day's reading for one chart does not change during the day, so it is
 *  kept on the device and drawn by the document itself on the next open. The
 *  key carries the birth details, so a changed profile can never show the
 *  previous chart's answer. */
const KEY = "astroverse.day.v1";

export interface CachedDay<T = unknown> {
  key: string;
  data: T;
}

export function dayKey(profile: {
  date?: string;
  time?: string | null;
  place?: { latitude: number; longitude: number } | null;
}): string {
  const today = appDayIso();
  const lat = profile.place ? Number(profile.place.latitude).toFixed(4) : "";
  const lon = profile.place ? Number(profile.place.longitude).toFixed(4) : "";
  return [today, profile.date ?? "", profile.time ?? "", lat, lon].join("|");
}

export function writeDayCache<T>(profile: Parameters<typeof dayKey>[0], data: T): void {
  try {
    const payload: CachedDay<T> = { key: dayKey(profile), data };
    window.localStorage.setItem(KEY, JSON.stringify(payload));
  } catch {
    /* Blocked storage just means the next open waits as it does today. */
  }
}

/** The stored reading for this chart and this date, or null when there is none
 *  or it belongs to a different chart or a different day. */
export function readDayCache<T>(profile: Parameters<typeof dayKey>[0]): T | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedDay<T>;
    if (!parsed || parsed.key !== dayKey(profile)) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

export function clearDayCache(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* Nothing to clear. */
  }
}
