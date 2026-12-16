/**
 * App state as a small external store (useSyncExternalStore), so screens share
 * the birth profile, chart and reading without prop drilling or state-in-effect.
 */
import type { BirthChartResult, AstrologySystem } from "@/lib/astrology/types";
import type { GeoPlace } from "@/lib/astrology/geo";

export interface ManualPlace {
  latitude: number;
  longitude: number;
  timeZone: string;
}

export interface BirthProfile {
  /** Optional. Only the name-based readings use it. */
  name?: string;
  date: string;
  time: string;
  timeUnknown: boolean;
  place: GeoPlace | null;
  manual: ManualPlace | null;
  system: AstrologySystem;
}

export interface ResolvedInfo {
  utcTimestamp: string;
  offsetMinutes: number;
  timeZone: string | null;
  placeLabel: string | null;
  birthTimeKnown: boolean;
}

export type LoadStatus = "idle" | "loading" | "ready" | "error";

export interface AppSnapshot {
  hydrated: boolean;
  profile: BirthProfile | null;
  chart: BirthChartResult | null;
  resolved: ResolvedInfo | null;
  chartStatus: LoadStatus;
  chartError: string | null;
}

const STORAGE_KEY = "astroverse.profile.v1";

export const SERVER_SNAPSHOT: AppSnapshot = {
  hydrated: false,
  profile: null,
  chart: null,
  resolved: null,
  chartStatus: "idle",
  chartError: null,
};

let snapshot: AppSnapshot = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();

function emit(next: Partial<AppSnapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((l) => l());
}

export function subscribeApp(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function getAppSnapshot(): AppSnapshot {
  return snapshot;
}

function persist(profile: BirthProfile | null) {
  if (typeof window === "undefined") return;
  try {
    if (profile) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    else window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // private mode: keep it in memory only
  }
}

function readStored(): BirthProfile | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BirthProfile;
    if (!parsed?.date || !parsed?.system) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function coordinatesFor(profile: BirthProfile): { latitude: number; longitude: number; timeZone: string } | null {
  if (profile.place) {
    return { latitude: profile.place.latitude, longitude: profile.place.longitude, timeZone: profile.place.timeZone };
  }
  if (profile.manual) return profile.manual;
  return null;
}

export function placeLabelFor(profile: BirthProfile): string {
  if (profile.place) {
    return [profile.place.name, profile.place.region, profile.place.country].filter(Boolean).join(", ");
  }
  if (profile.manual) return `${profile.manual.latitude.toFixed(2)}, ${profile.manual.longitude.toFixed(2)}`;
  return "Unknown place";
}

export async function calculateChart(profile?: BirthProfile): Promise<void> {
  const active = profile ?? snapshot.profile;
  if (!active) return;
  const coords = coordinatesFor(active);
  if (!coords) {
    emit({ chartStatus: "error", chartError: "Add a birthplace before calculating." });
    return;
  }

  emit({ chartStatus: "loading", chartError: null });
  try {
    const res = await fetch("/api/chart", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        birthDate: active.date,
        birthTime: active.timeUnknown ? null : active.time,
        birthTimeUnknown: active.timeUnknown,
        latitude: coords.latitude,
        longitude: coords.longitude,
        timeZone: coords.timeZone,
        system: active.system,
        placeLabel: placeLabelFor(active),
      }),
    });
    const data = (await res.json()) as { chart?: BirthChartResult; resolved?: ResolvedInfo; error?: string };
    if (!res.ok || !data.chart) {
      emit({ chartStatus: "error", chartError: data.error ?? "Could not calculate that chart." });
      return;
    }
    emit({
      chart: data.chart,
      resolved: data.resolved ?? null,
      chartStatus: "ready",
      chartError: null,
    });
  } catch {
    emit({ chartStatus: "error", chartError: "Network problem while calculating. Try again." });
  }
}

export function saveProfile(profile: BirthProfile): void {
  // A new chart must never show the previous one's reading.
  try {
    window.localStorage.removeItem("astroverse.day.v1");
  } catch {
    /* Nothing stored, nothing to clear. */
  }

  // Tell the next open, before it paints, that this device has a profile.
  try {
    if (typeof document !== "undefined") {
      document.cookie = "astroverse_profile=1; max-age=31536000; path=/; SameSite=Lax";
    }
  } catch {
    /* A browser that refuses cookies still keeps the profile in storage. */
  }

  // Tell the server this device has a profile, so the next open can render the
  // right first screen as HTML instead of guessing in the browser.
  try {
    if (typeof document !== "undefined") {
      document.cookie = "astroverse_profile=1; max-age=31536000; path=/; SameSite=Lax";
    }
  } catch {
    /* A browser that refuses cookies still keeps the profile in storage. */
  }

  persist(profile);
  emit({ profile, hydrated: true, chart: null, resolved: null });
  void calculateChart(profile);
}

export function updateSystem(system: AstrologySystem): void {
  const profile = snapshot.profile;
  if (!profile) return;
  const next = { ...profile, system };
  persist(next);
  emit({ profile: next });
  void calculateChart(next);
}

export function resetProfile(): void {
  persist(null);
  emit({ ...SERVER_SNAPSHOT, hydrated: true });
}

export function hydrate(): void {
  if (snapshot.hydrated) return;
  const stored = readStored();
  if (!stored) {
    emit({ hydrated: true });
    return;
  }
  emit({ profile: stored, hydrated: true });
  void calculateChart(stored);
}
