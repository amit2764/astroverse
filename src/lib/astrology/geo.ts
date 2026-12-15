/**
 * Place lookup and timezone resolution for birth data.
 *
 * Geocoding uses Open-Meteo's public geocoding API: no key, no account, no
 * payment. If that service is unreachable we fall back to a small built-in
 * gazetteer of common cities, and the UI always offers manual latitude,
 * longitude and timezone entry as the last resort.
 *
 * Timezone offsets are derived for the *birth date* using the IANA database
 * bundled with the runtime (Intl), so historical daylight-saving rules apply
 * rather than today's offset.
 */

export interface GeoPlace {
  id: string;
  name: string;
  region?: string;
  country?: string;
  latitude: number;
  longitude: number;
  timeZone: string;
}

export function formatPlace(place: GeoPlace): string {
  return [place.name, place.region, place.country].filter(Boolean).join(", ");
}

/** Small offline fallback so a dead network still lets common places through. */
const LOCAL_PLACES: GeoPlace[] = [
  { id: "local-prayagraj", name: "Prayagraj", region: "Uttar Pradesh", country: "India", latitude: 25.4358, longitude: 81.8463, timeZone: "Asia/Kolkata" },
  { id: "local-allahabad", name: "Allahabad", region: "Uttar Pradesh", country: "India", latitude: 25.4358, longitude: 81.8463, timeZone: "Asia/Kolkata" },
  { id: "local-lucknow", name: "Lucknow", region: "Uttar Pradesh", country: "India", latitude: 26.8467, longitude: 80.9462, timeZone: "Asia/Kolkata" },
  { id: "local-varanasi", name: "Varanasi", region: "Uttar Pradesh", country: "India", latitude: 25.3176, longitude: 82.9739, timeZone: "Asia/Kolkata" },
  { id: "local-delhi", name: "Delhi", region: "Delhi", country: "India", latitude: 28.6139, longitude: 77.209, timeZone: "Asia/Kolkata" },
  { id: "local-newdelhi", name: "New Delhi", region: "Delhi", country: "India", latitude: 28.6139, longitude: 77.209, timeZone: "Asia/Kolkata" },
  { id: "local-mumbai", name: "Mumbai", region: "Maharashtra", country: "India", latitude: 19.076, longitude: 72.8777, timeZone: "Asia/Kolkata" },
  { id: "local-bengaluru", name: "Bengaluru", region: "Karnataka", country: "India", latitude: 12.9716, longitude: 77.5946, timeZone: "Asia/Kolkata" },
  { id: "local-bangalore", name: "Bangalore", region: "Karnataka", country: "India", latitude: 12.9716, longitude: 77.5946, timeZone: "Asia/Kolkata" },
  { id: "local-kolkata", name: "Kolkata", region: "West Bengal", country: "India", latitude: 22.5726, longitude: 88.3639, timeZone: "Asia/Kolkata" },
  { id: "local-chennai", name: "Chennai", region: "Tamil Nadu", country: "India", latitude: 13.0827, longitude: 80.2707, timeZone: "Asia/Kolkata" },
  { id: "local-hyderabad", name: "Hyderabad", region: "Telangana", country: "India", latitude: 17.385, longitude: 78.4867, timeZone: "Asia/Kolkata" },
  { id: "local-jaipur", name: "Jaipur", region: "Rajasthan", country: "India", latitude: 26.9124, longitude: 75.7873, timeZone: "Asia/Kolkata" },
  { id: "local-patna", name: "Patna", region: "Bihar", country: "India", latitude: 25.5941, longitude: 85.1376, timeZone: "Asia/Kolkata" },
  { id: "local-kanpur", name: "Kanpur", region: "Uttar Pradesh", country: "India", latitude: 26.4499, longitude: 80.3319, timeZone: "Asia/Kolkata" },
  { id: "local-gorakhpur", name: "Gorakhpur", region: "Uttar Pradesh", country: "India", latitude: 26.7606, longitude: 83.3732, timeZone: "Asia/Kolkata" },
  { id: "local-london", name: "London", region: "England", country: "United Kingdom", latitude: 51.5074, longitude: -0.1278, timeZone: "Europe/London" },
  { id: "local-newyork", name: "New York", region: "New York", country: "United States", latitude: 40.7128, longitude: -74.006, timeZone: "America/New_York" },
  { id: "local-dubai", name: "Dubai", region: "Dubai", country: "United Arab Emirates", latitude: 25.2048, longitude: 55.2708, timeZone: "Asia/Dubai" },
  { id: "local-singapore", name: "Singapore", country: "Singapore", latitude: 1.3521, longitude: 103.8198, timeZone: "Asia/Singapore" },
  { id: "local-sydney", name: "Sydney", region: "New South Wales", country: "Australia", latitude: -33.8688, longitude: 151.2093, timeZone: "Australia/Sydney" },
  { id: "local-toronto", name: "Toronto", region: "Ontario", country: "Canada", latitude: 43.6532, longitude: -79.3832, timeZone: "America/Toronto" },
  { id: "local-kathmandu", name: "Kathmandu", country: "Nepal", latitude: 27.7172, longitude: 85.324, timeZone: "Asia/Kathmandu" },
  { id: "local-colombo", name: "Colombo", country: "Sri Lanka", latitude: 6.9271, longitude: 79.8612, timeZone: "Asia/Colombo" },
  { id: "local-dhaka", name: "Dhaka", country: "Bangladesh", latitude: 23.8103, longitude: 90.4125, timeZone: "Asia/Dhaka" },
];

function normalise(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function localMatches(query: string): GeoPlace[] {
  const q = normalise(query);
  if (!q) return [];
  const exact: GeoPlace[] = [];
  const partial: GeoPlace[] = [];
  for (const place of LOCAL_PLACES) {
    const name = normalise(place.name);
    if (name === q) exact.push(place);
    else if (name.startsWith(q) || name.includes(q)) partial.push(place);
  }
  return [...exact, ...partial].slice(0, 6);
}

interface OpenMeteoResult {
  id: number;
  name: string;
  latitude: number;
  longitude: number;
  country?: string;
  admin1?: string;
  timezone?: string;
}

const cache = new Map<string, { at: number; places: GeoPlace[] }>();
const CACHE_TTL_MS = 1000 * 60 * 60 * 12;

export async function searchPlaces(query: string): Promise<GeoPlace[]> {
  const trimmed = query.trim();
  if (trimmed.length < 2) return [];

  const key = normalise(trimmed);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.places;

  const url =
    "https://geocoding-api.open-meteo.com/v1/search?name=" +
    encodeURIComponent(trimmed) +
    "&count=6&language=en&format=json";

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(6000),
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`geocoder responded ${res.status}`);
    const data = (await res.json()) as { results?: OpenMeteoResult[] };
    const places: GeoPlace[] = (data.results ?? [])
      .filter((r) => typeof r.latitude === "number" && typeof r.longitude === "number" && !!r.timezone)
      .map((r) => ({
        id: `om-${r.id}`,
        name: r.name,
        region: r.admin1,
        country: r.country,
        latitude: r.latitude,
        longitude: r.longitude,
        timeZone: r.timezone as string,
      }));
    if (places.length > 0) {
      cache.set(key, { at: Date.now(), places });
      return places;
    }
  } catch {
    // fall through to the offline gazetteer
  }

  const fallback = localMatches(trimmed);
  if (fallback.length > 0) cache.set(key, { at: Date.now(), places: fallback });
  return fallback;
}

/**
 * Offset in minutes (local minus UTC) of a timezone at a given instant.
 * Uses the IANA rules bundled with the runtime, so DST at the birth date applies.
 */
export function offsetMinutesAt(utcMs: number, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const parts = formatter.formatToParts(new Date(utcMs));
  const value = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asIfUtc = Date.UTC(
    value("year"),
    value("month") - 1,
    value("day"),
    value("hour") % 24,
    value("minute"),
    value("second")
  );
  return Math.round((asIfUtc - utcMs) / 60000);
}

export function isValidTimeZone(timeZone: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * Convert a wall-clock birth time in a named zone to the UTC instant and the
 * offset in force on that date. Two passes so a birth time near a DST change
 * resolves against the offset actually in effect.
 */
export function resolveBirthMoment(
  birthDate: string,
  birthTime: string,
  timeZone: string
): { utc: Date; offsetMinutes: number } {
  if (!isValidTimeZone(timeZone)) throw new Error(`Unknown timezone: ${timeZone}`);
  const [year, month, day] = birthDate.split("-").map(Number);
  const [hour, minute] = birthTime.split(":").map(Number);
  if (!year || !month || !day || Number.isNaN(hour) || Number.isNaN(minute)) {
    throw new Error("Invalid birth date or time");
  }
  const naiveUtc = Date.UTC(year, month - 1, day, hour, minute, 0);
  let offsetMinutes = offsetMinutesAt(naiveUtc, timeZone);
  let utcMs = naiveUtc - offsetMinutes * 60000;
  const refined = offsetMinutesAt(utcMs, timeZone);
  if (refined !== offsetMinutes) {
    offsetMinutes = refined;
    utcMs = naiveUtc - offsetMinutes * 60000;
  }
  return { utc: new Date(utcMs), offsetMinutes };
}

export function formatOffset(minutes: number): string {
  const sign = minutes < 0 ? "-" : "+";
  const abs = Math.abs(minutes);
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `UTC${sign}${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
