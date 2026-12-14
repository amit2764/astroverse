"use client";

import React from "react";
import type { BirthChartResult } from "@/lib/astrology/types";

const ZODIAC_GLYPHS = [
  "♈", "♉", "♊", "♋", "♌", "♍",
  "♎", "♏", "♐", "♑", "♒", "♓",
];

const PLANET_GLYPHS: Record<string, string> = {
  Sun: "☉",
  Moon: "☽",
  Mercury: "☿",
  Venus: "♀",
  Mars: "♂",
  Jupiter: "♃",
  Saturn: "♄",
  Uranus: "♅",
  Neptune: "♆",
  Pluto: "♇",
};

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

export function NatalChartWheel({ chart }: { chart: BirthChartResult }) {
  const cx = 170;
  const cy = 170;
  const rOuter = 156;
  const rZodiac = 130;
  const rHouses = 104;
  const rAspects = 68;

  // Rotate chart so 0° Aries is at top if Ascendant unknown, or Ascendant at left (270°)
  const ascOffset = chart.houses.length > 0 ? 270 - chart.houses[0] : 0;
  const toAngle = (lon: number) => (lon + ascOffset + 360) % 360;

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 340 340"
        className="w-full max-w-[320px] select-none"
        role="img"
        aria-label={`Natal chart wheel (${chart.system})`}
      >
        {/* Outer zodiac ring */}
        <circle cx={cx} cy={cy} r={rOuter} fill="#FFFFFF" stroke="#211D35" strokeWidth="1.2" />
        <circle cx={cx} cy={cy} r={rZodiac} fill="#F7F5F1" stroke="#211D35" strokeWidth="1" />
        <circle cx={cx} cy={cy} r={rHouses} fill="#FFFFFF" stroke="#E8E4DD" strokeWidth="1" />
        <circle cx={cx} cy={cy} r={rAspects} fill="#FFFFFF" stroke="#E8E4DD" strokeWidth="0.8" />

        {/* 12 Zodiac Sign Divisions */}
        {ZODIAC_GLYPHS.map((glyph, i) => {
          const startDeg = toAngle(i * 30);
          const midDeg = toAngle(i * 30 + 15);
          const p1 = polarToCartesian(cx, cy, rZodiac, startDeg);
          const p2 = polarToCartesian(cx, cy, rOuter, startDeg);
          const labelPos = polarToCartesian(cx, cy, (rOuter + rZodiac) / 2, midDeg);
          return (
            <g key={glyph}>
              <line x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke="#211D35" strokeWidth="0.7" />
              <text
                x={labelPos.x}
                y={labelPos.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="12"
                fill="#211D35"
              >
                {glyph}
              </text>
            </g>
          );
        })}

        {/* 12 House Cusps (when birth time is known) */}
        {chart.houses.map((cuspLon, idx) => {
          const deg = toAngle(cuspLon);
          const pInner = polarToCartesian(cx, cy, rAspects, deg);
          const pOuter = polarToCartesian(cx, cy, rZodiac, deg);
          const numPos = polarToCartesian(cx, cy, (rHouses + rAspects) / 2, toAngle(cuspLon + 15));
          const isAxis = idx === 0 || idx === 3 || idx === 6 || idx === 9;
          return (
            <g key={idx}>
              <line
                x1={pInner.x}
                y1={pInner.y}
                x2={pOuter.x}
                y2={pOuter.y}
                stroke={isAxis ? "#211D35" : "#D6D0C6"}
                strokeWidth={isAxis ? "1.1" : "0.6"}
              />
              <text
                x={numPos.x}
                y={numPos.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="8.5"
                fill="#777286"
              >
                {idx + 1}
              </text>
            </g>
          );
        })}

        {/* Aspect Lines */}
        {chart.aspects.slice(0, 14).map((asp, i) => {
          const pA = chart.planets.find((p) => p.planet === asp.planetA);
          const pB = chart.planets.find((p) => p.planet === asp.planetB);
          if (!pA || !pB) return null;
          const posA = polarToCartesian(cx, cy, rAspects, toAngle(pA.longitude));
          const posB = polarToCartesian(cx, cy, rAspects, toAngle(pB.longitude));
          const color =
            asp.aspect === "Trine" || asp.aspect === "Sextile"
              ? "#6E5ACB"
              : asp.aspect === "Square" || asp.aspect === "Opposition"
                ? "#C9A66B"
                : "#211D35";
          return (
            <line
              key={i}
              x1={posA.x}
              y1={posA.y}
              x2={posB.x}
              y2={posB.y}
              stroke={color}
              strokeWidth="0.75"
              strokeOpacity="0.65"
            />
          );
        })}

        {/* Planetary Glyphs */}
        {chart.planets.map((planet) => {
          const deg = toAngle(planet.longitude);
          const pos = polarToCartesian(cx, cy, (rZodiac + rHouses) / 2, deg);
          return (
            <g key={planet.planet}>
              <circle cx={pos.x} cy={pos.y} r="9" fill="#FFFFFF" stroke="#E8E4DD" strokeWidth="0.8" />
              <text
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="11"
                fill="#211D35"
              >
                {PLANET_GLYPHS[planet.planet] ?? planet.planet[0]}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
