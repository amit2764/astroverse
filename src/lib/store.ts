/**
 * App state as a small external store (useSyncExternalStore), so screens share
 * the birth profile, chart and reading without prop drilling or state-in-effect.
 */
import type { BirthChartResult, AstrologySystem } from "@/lib/astrology/types";
import type { GeoPlace } from "@/lib/astrology/geo";
import type { DailyReading } from "@/lib/ai/reading";

export interface ManualPlace {
  latitude: number;
  longitude: number;
  timeZone: string;
}

export interface BirthProfile {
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
  reading: DailyReading | null;
  readingStatus: LoadStatus;
  readingError: string | null;
}

const STORAGE_KEY = "astroverse.profile.v1";

export const SERVER_SNAPSHOT: AppSnapshot = {
  hydrated: false,
  profile: null,
  chart: null,
  resolved: null,
  chartStatus: "idle",
  chartError: null,
  reading: null,
  readingStatus: "idle",
  readingError: null,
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
      reading: null,
      readingStatus: "idle",
      readingError: null,
    });
    void loadReading();
  } catch {
    emit({ chartStatus: "error", chartError: "Network problem while calculating. Try again." });
  }
}

export function saveProfile(profile: BirthProfile): void {
  persist(profile);
  emit({
    profile,
    hydrated: true,
    chart: null,
    resolved: null,
    reading: null,
    readingStatus: "idle",
  });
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

export async function loadReading(force = false): Promise<void> {
  const chart = snapshot.chart;
  if (!chart) return;
  if (!force && snapshot.readingStatus === "ready") return;
  emit({ readingStatus: "loading", readingError: null });
  try {
    const res = await fetch("/api/reading", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chart }),
    });
    const data = (await res.json()) as { reading?: DailyReading; error?: string };
    if (!res.ok || !data.reading) {
      emit({ readingStatus: "error", readingError: data.error ?? "Could not build today's reading." });
      return;
    }
    emit({ reading: data.reading, readingStatus: "ready", readingError: null });
  } catch {
    emit({ readingStatus: "error", readingError: "Network problem while building the reading." });
  }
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
