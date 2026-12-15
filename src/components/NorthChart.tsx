"use client";

import React from "react";
import type { KundliHouse, KundliPlanet } from "@/lib/astrology/kundli";

/** Where each house sits in the classical North Indian diamond, 0..1 of the square. */
const SLOTS: Array<{ house: number; x: number; y: number }> = [
  { house: 1, x: 0.5, y: 0.24 },
  { house: 2, x: 0.25, y: 0.11 },
  { house: 3, x: 0.11, y: 0.25 },
  { house: 4, x: 0.25, y: 0.5 },
  { house: 5, x: 0.11, y: 0.75 },
  { house: 6, x: 0.25, y: 0.89 },
  { house: 7, x: 0.5, y: 0.76 },
  { house: 8, x: 0.75, y: 0.89 },
  { house: 9, x: 0.89, y: 0.75 },
  { house: 10, x: 0.75, y: 0.5 },
  { house: 11, x: 0.89, y: 0.25 },
  { house: 12, x: 0.75, y: 0.11 },
];

const ABBREV: Record<string, string> = {
  Sun: "Su", Moon: "Mo", Mars: "Ma", Mercury: "Me", Jupiter: "Ju",
  Venus: "Ve", Saturn: "Sa", Rahu: "Ra", Ketu: "Ke",
};

const SIGN_ABBREV: Record<string, string> = {
  Aries: "Ar", Taurus: "Ta", Gemini: "Ge", Cancer: "Cn", Leo: "Le", Virgo: "Vi",
  Libra: "Li", Scorpio: "Sc", Sagittarius: "Sg", Capricorn: "Cp", Aquarius: "Aq", Pisces: "Pi",
};

/**
 * The North Indian kundli: a square with both diagonals and the inner diamond,
 * twelve compartments read anticlockwise from the top centre. This is the shape
 * Indian readers scan fluently, so it is used as-is rather than restyled.
 */
export function NorthChart({
  houses,
  planets,
  ascendant,
}: {
  houses: KundliHouse[];
  planets: KundliPlanet[];
  ascendant: string | null;
}) {
  const S = 300;
  const p = (v: number) => v * S;

  return (
    <svg viewBox={`0 0 ${S} ${S}`} className="h-auto w-full" role="img" aria-label="North Indian kundli chart">
      <rect x="1" y="1" width={S - 2} height={S - 2} fill="var(--surface)" stroke="var(--border)" strokeWidth="1.5" />
      {/* diagonals */}
      <line x1="1" y1="1" x2={S - 1} y2={S - 1} stroke="var(--border)" strokeWidth="1.2" />
      <line x1={S - 1} y1="1" x2="1" y2={S - 1} stroke="var(--border)" strokeWidth="1.2" />
      {/* inner diamond */}
      <polygon
        points={`${S / 2},1 ${S - 1},${S / 2} ${S / 2},${S - 1} 1,${S / 2}`}
        fill="none"
        stroke="var(--border)"
        strokeWidth="1.2"
      />

      {SLOTS.map((slot) => {
        const house = houses.find((h) => h.house === slot.house);
        const inHouse = planets.filter((pl) => pl.house === slot.house);
        const cx = p(slot.x);
        const cy = p(slot.y);
        return (
          <g key={slot.house}>
            <text x={cx} y={cy - 10} textAnchor="middle" fontSize="8" fill="var(--muted)">
              {slot.house}
            </text>
            <text x={cx} y={cy + 1} textAnchor="middle" fontSize="10" fontWeight="600" fill="var(--accent)">
              {house ? SIGN_ABBREV[house.sign] : "—"}
            </text>
            <text x={cx} y={cy + 14} textAnchor="middle" fontSize="9" fill="var(--text)">
              {inHouse.map((pl) => ABBREV[pl.planet] ?? pl.planet).join(" ")}
            </text>
          </g>
        );
      })}

      <text x={S - 8} y={S - 8} textAnchor="end" fontSize="8" fill="var(--muted)">
        {ascendant ? `Lagna ${SIGN_ABBREV[ascendant]}` : "no lagna"}
      </text>
    </svg>
  );
}
