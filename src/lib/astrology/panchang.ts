import * as Astronomy from "astronomy-engine";
import { getLahiriAyanamsa } from "./engine";

const norm = (d: number) => ((d % 360) + 360) % 360;

export const TITHI_NAMES = [
  "Pratipada", "Dwitiya", "Tritiya", "Chaturthi", "Panchami", "Shashthi", "Saptami",
  "Ashtami", "Navami", "Dashami", "Ekadashi", "Dwadashi", "Trayodashi", "Chaturdashi",
];

export const NAKSHATRAS = [
  "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu",
  "Pushya", "Ashlesha", "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra",
  "Swati", "Vishakha", "Anuradha", "Jyeshtha", "Mula", "Purva Ashadha", "Uttara Ashadha",
  "Shravana", "Dhanishta", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
];

export const YOGAS = [
  "Vishkambha", "Priti", "Ayushman", "Saubhagya", "Shobhana", "Atiganda", "Sukarma",
  "Dhriti", "Shula", "Ganda", "Vriddhi", "Dhruva", "Vyaghata", "Harshana", "Vajra",
  "Siddhi", "Vyatipata", "Variyana", "Parigha", "Shiva", "Siddha", "Sadhya", "Shubha",
  "Shukla", "Brahma", "Indra", "Vaidhriti",
];

const KARANA_CYCLE = ["Bava", "Balava", "Kaulava", "Taitila", "Gara", "Vanija", "Vishti"];

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** The eight parts of the day in Choghadiya, by weekday. Char, Labh, Amrit and
 *  Shubh are read as good; Udveg, Rog and Kaal as to be avoided. */
const CHOGHADIYA: Record<number, string[]> = {
  0: ["Udveg", "Char", "Labh", "Amrit", "Kaal", "Shubh", "Rog", "Udveg"],
  1: ["Amrit", "Kaal", "Shubh", "Rog", "Udveg", "Char", "Labh", "Amrit"],
  2: ["Rog", "Udveg", "Char", "Labh", "Amrit", "Kaal", "Shubh", "Rog"],
  3: ["Labh", "Amrit", "Kaal", "Shubh", "Rog", "Udveg", "Char", "Labh"],
  4: ["Shubh", "Rog", "Udveg", "Char", "Labh", "Amrit", "Kaal", "Shubh"],
  5: ["Char", "Labh", "Amrit", "Kaal", "Shubh", "Rog", "Udveg", "Char"],
  6: ["Kaal", "Shubh", "Rog", "Udveg", "Char", "Labh", "Amrit", "Kaal"],
};

const GOOD_CHOGHADIYA = new Set(["Char", "Labh", "Amrit", "Shubh"]);

/** Rahu Kaal is one eighth of the daylight, and which eighth depends on the weekday. */
const RAHU_PART: Record<number, number> = { 0: 7, 1: 1, 2: 6, 3: 4, 4: 5, 5: 3, 6: 2 };
/** Gulika Kaal uses the same division with a different weekday order. */
const GULIKA_PART: Record<number, number> = { 0: 6, 1: 5, 2: 4, 3: 3, 4: 2, 5: 1, 6: 0 };

/** The hora sequence: each planetary hour is ruled by the next lord in this order. */
export const HORA_ORDER = ["Sun", "Venus", "Mercury", "Moon", "Saturn", "Jupiter", "Mars"];
/** The lord each weekday starts on. */
export const DAY_LORDS = ["Sun", "Moon", "Mars", "Mercury", "Jupiter", "Venus", "Saturn"];

export interface HoraHour {
  lord: string;
  start: string;
  end: string;
  night: boolean;
}

export interface PanchangWindow {
  name: string;
  start: string;
  end: string;
  good?: boolean;
}

export interface Panchang {
  date: string;
  weekday: string;
  tithi: { index: number; name: string; paksha: "Shukla" | "Krishna"; percent: number };
  nakshatra: { index: number; name: string; pada: number };
  yoga: { index: number; name: string };
  karana: { index: number; name: string };
  sunrise: string | null;
  sunset: string | null;
  daylightMinutes: number | null;
  rahuKaal: PanchangWindow | null;
  gulikaKaal: PanchangWindow | null;
  abhijit: PanchangWindow | null;
  choghadiya: PanchangWindow[];
  hora: HoraHour[];
  moonPhase: string;
}

const hhmm = (d: Date, offsetMinutes: number) => {
  const t = new Date(d.getTime() + offsetMinutes * 60000);
  return `${String(t.getUTCHours()).padStart(2, "0")}:${String(t.getUTCMinutes()).padStart(2, "0")}`;
};

export function tithiOf(sunLon: number, moonLon: number) {
  const diff = norm(moonLon - sunLon);
  const raw = diff / 12;
  const index = Math.floor(raw);
  const paksha = index < 15 ? "Shukla" : "Krishna";
  const within = index % 15;
  const name = within === 14 ? (paksha === "Shukla" ? "Purnima" : "Amavasya") : TITHI_NAMES[within];
  return { index, name, paksha: paksha as "Shukla" | "Krishna", percent: Math.round((raw - index) * 100) };
}

export function karanaOf(sunLon: number, moonLon: number) {
  const index = Math.floor(norm(moonLon - sunLon) / 6);
  const name =
    index === 0 ? "Kimstughna" : index >= 57 ? ["Shakuni", "Chatushpada", "Naga"][index - 57] : KARANA_CYCLE[(index - 1) % 7];
  return { index, name };
}

/** The five limbs read at any single moment: tithi, nakshatra, yoga, karana,
 *  and the sidereal longitude of the Moon. The panchang reads them at local
 *  noon; a muhurta reads the same limbs at sunrise. */
export function elementsAt(moment: Date) {
  const sunLon = norm(Astronomy.SunPosition(moment).elon);
  const moonLon = norm(Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Moon, moment, true)).elon);
  const ayan = getLahiriAyanamsa(moment);
  const siderealMoon = norm(moonLon - ayan);

  const tithi = tithiOf(sunLon, moonLon);
  const nakIndex = Math.floor(siderealMoon / (360 / 27));
  const pada = Math.floor((siderealMoon % (360 / 27)) / (360 / 108)) + 1;
  const yogaIndex = Math.floor(norm(sunLon + moonLon) / (360 / 27));
  const karana = karanaOf(sunLon, moonLon);
  return {
    tithi,
    nakshatra: { index: nakIndex, name: NAKSHATRAS[nakIndex], pada },
    yoga: { index: yogaIndex, name: YOGAS[yogaIndex] },
    karana,
    siderealMoon,
    moonPhaseAngle: norm(moonLon - sunLon),
  };
}

export function panchangFor(date: Date, latitude: number, longitude: number, offsetMinutes: number): Panchang {
  const [y, m, d] = [date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()];
  // Local noon is the reference moment for the day's elements.
  const noon = new Date(Date.UTC(y, m, d, 12, 0) - offsetMinutes * 60000);
  const { tithi, nakshatra, yoga, karana, moonPhaseAngle } = elementsAt(noon);
  const nakIndex = nakshatra.index;
  const pada = nakshatra.pada;
  const yogaIndex = yoga.index;

  const observer = new Astronomy.Observer(latitude, longitude, 0);
  const localMidnight = new Date(Date.UTC(y, m, d, 0, 0) - offsetMinutes * 60000);
  const rise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, 1, localMidnight, 1.2);
  const set = rise ? Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, -1, rise.date, 1.2) : null;
  const weekday = new Date(Date.UTC(y, m, d)).getUTCDay();

  let rahuKaal: PanchangWindow | null = null;
  let gulikaKaal: PanchangWindow | null = null;
  let abhijit: PanchangWindow | null = null;
  let choghadiya: PanchangWindow[] = [];
  let daylightMinutes: number | null = null;

  if (rise && set) {
    const start = rise.date.getTime();
    const end = set.date.getTime();
    const part = (end - start) / 8;
    daylightMinutes = Math.round((end - start) / 60000);
    const slot = (i: number) => ({
      start: hhmm(new Date(start + i * part), offsetMinutes),
      end: hhmm(new Date(start + (i + 1) * part), offsetMinutes),
    });
    rahuKaal = { name: "Rahu Kaal", ...slot(RAHU_PART[weekday]) };
    gulikaKaal = { name: "Gulika Kaal", ...slot(GULIKA_PART[weekday]) };
    const eighth = (end - start) / 15;
    const mid = (start + end) / 2;
    abhijit = { name: "Abhijit", start: hhmm(new Date(mid - eighth), offsetMinutes), end: hhmm(new Date(mid + eighth), offsetMinutes) };
    choghadiya = (CHOGHADIYA[weekday] ?? CHOGHADIYA[0]).map((name, i) => ({
      name,
      ...slot(i),
      good: GOOD_CHOGHADIYA.has(name),
    }));
  }

  const hora: HoraHour[] = [];
  if (rise && set) {
    const nextRise = Astronomy.SearchRiseSet(Astronomy.Body.Sun, observer, 1, new Date(set.date.getTime() + 3600000), 1.2);
    const startIndex = HORA_ORDER.indexOf(DAY_LORDS[weekday]);
    // Boundaries are computed once and shared, so one hour's end is exactly the
    // next hour's start rather than a separately rounded value.
    const bounds = (fromMs: number, toMs: number) =>
      Array.from({ length: 13 }, (_, i) => fromMs + ((toMs - fromMs) * i) / 12);
    const dayBounds = bounds(rise.date.getTime(), set.date.getTime());
    for (let i = 0; i < 12; i++) {
      hora.push({
        lord: HORA_ORDER[(startIndex + i) % 7],
        start: hhmm(new Date(dayBounds[i]), offsetMinutes),
        end: hhmm(new Date(dayBounds[i + 1]), offsetMinutes),
        night: false,
      });
    }
    if (nextRise) {
      const nightBounds = bounds(set.date.getTime(), nextRise.date.getTime());
      for (let i = 0; i < 12; i++) {
        hora.push({
          lord: HORA_ORDER[(startIndex + 12 + i) % 7],
          start: hhmm(new Date(nightBounds[i]), offsetMinutes),
          end: hhmm(new Date(nightBounds[i + 1]), offsetMinutes),
          night: true,
        });
      }
    }
  }

  const moonPhase =
    moonPhaseAngle < 11.25 || moonPhaseAngle >= 348.75 ? "new moon"
    : moonPhaseAngle < 78.75 ? "crescent"
    : moonPhaseAngle < 101.25 ? "first quarter"
    : moonPhaseAngle < 168.75 ? "gibbous"
    : moonPhaseAngle < 191.25 ? "full moon"
    : moonPhaseAngle < 258.75 ? "disseminating"
    : moonPhaseAngle < 281.25 ? "last quarter"
    : "balsamic";

  return {
    date: `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
    weekday: WEEKDAYS[weekday],
    tithi,
    nakshatra: { index: nakIndex, name: NAKSHATRAS[nakIndex], pada },
    yoga: { index: yogaIndex, name: YOGAS[yogaIndex] },
    karana,
    sunrise: rise ? hhmm(rise.date, offsetMinutes) : null,
    sunset: set ? hhmm(set.date, offsetMinutes) : null,
    daylightMinutes,
    rahuKaal,
    gulikaKaal,
    abhijit,
    choghadiya,
    hora,
    moonPhase,
  };
}
