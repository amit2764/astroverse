export type AstrologySystem = "western" | "vedic";

export interface BirthInput {
  birthDate: string; // YYYY-MM-DD
  birthTime?: string | null; // HH:MM (24h)
  birthTimeUnknown: boolean;
  latitude: number;
  longitude: number;
  timezoneOffsetMinutes?: number; // e.g. 0 for UTC, 60 for UTC+1
}

export interface PlanetaryPosition {
  planet: string;
  longitude: number; // 0..360
  sign: string;
  degreeInSign: number; // 0..30
  house: number | null;
  retrograde: boolean;
  nakshatra?: string; // Vedic only
}

export interface ChartAspect {
  planetA: string;
  planetB: string;
  aspect: "Conjunction" | "Sextile" | "Square" | "Trine" | "Opposition";
  orb: number;
}

export interface BirthChartResult {
  system: AstrologySystem;
  ayanamsa: "lahiri" | null;
  ayanamsaDegrees: number | null;
  houseSystem: "equal" | "whole_sign";
  sunSign: string;
  moonSign: string;
  ascendantSign: string | null;
  ascendantDegree: number | null;
  accuracyLimited: boolean;
  planets: PlanetaryPosition[];
  houses: number[]; // 12 cusp longitudes when time is known
  aspects: ChartAspect[];
  metadata: {
    utcTimestamp: string;
    latitude: number;
    longitude: number;
    engine: string;
  };
}
