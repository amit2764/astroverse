import * as Astronomy from "astronomy-engine";

export type MoonPhaseName =
  | "New Moon"
  | "Waxing Crescent"
  | "First Quarter"
  | "Waxing Gibbous"
  | "Full Moon"
  | "Waning Gibbous"
  | "Last Quarter"
  | "Waning Crescent";

export interface MoonPhaseInfo {
  /** 0 = new, 90 = first quarter, 180 = full, 270 = last quarter */
  phaseAngle: number;
  /** 0..1 illuminated fraction of the disc */
  illumination: number;
  waxing: boolean;
  name: MoonPhaseName;
  glyph: string;
  /** Days until the next new moon, for "the moon is growing/darkening" copy */
  daysToNewMoon: number;
  daysToFullMoon: number;
  sign: string;
  degreeInSign: number;
}

const SIGNS = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

export function getMoonPhase(date: Date): MoonPhaseInfo {
  const phaseAngle = Astronomy.MoonPhase(date);
  const illumination = Astronomy.Illumination(Astronomy.Body.Moon, date).phase_fraction;
  const waxing = phaseAngle < 180;

  let name: MoonPhaseName;
  if (phaseAngle < 22.5 || phaseAngle >= 337.5) name = "New Moon";
  else if (phaseAngle < 67.5) name = "Waxing Crescent";
  else if (phaseAngle < 112.5) name = "First Quarter";
  else if (phaseAngle < 157.5) name = "Waxing Gibbous";
  else if (phaseAngle < 202.5) name = "Full Moon";
  else if (phaseAngle < 247.5) name = "Waning Gibbous";
  else if (phaseAngle < 292.5) name = "Last Quarter";
  else name = "Waning Crescent";

  const glyph =
    name === "New Moon" ? "🌑"
      : name === "Waxing Crescent" ? "🌒"
        : name === "First Quarter" ? "🌓"
          : name === "Waxing Gibbous" ? "🌔"
            : name === "Full Moon" ? "🌕"
              : name === "Waning Gibbous" ? "🌖"
                : name === "Last Quarter" ? "🌗"
                  : "🌘";

  const moonLongitude = Astronomy.Ecliptic(Astronomy.GeoVector(Astronomy.Body.Moon, date, true)).elon;
  const norm = ((moonLongitude % 360) + 360) % 360;

  const nextNew = Astronomy.SearchMoonPhase(0, date, 40);
  const nextFull = Astronomy.SearchMoonPhase(180, date, 40);
  const day = 86400000;

  return {
    phaseAngle: Number(phaseAngle.toFixed(2)),
    illumination: Number(illumination.toFixed(4)),
    waxing,
    name,
    glyph,
    daysToNewMoon: nextNew ? Number(((nextNew.date.getTime() - date.getTime()) / day).toFixed(1)) : 29.5,
    daysToFullMoon: nextFull ? Number(((nextFull.date.getTime() - date.getTime()) / day).toFixed(1)) : 14.8,
    sign: SIGNS[Math.floor(norm / 30) % 12],
    degreeInSign: Number((norm % 30).toFixed(2)),
  };
}
