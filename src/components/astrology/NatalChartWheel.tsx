"use client";

import React from "react";
import type { BirthChartResult } from "@/lib/astrology/types";

const ZODIAC_GLYPHS = ["♈", "♉", "♊", "♋", "♌", "♍", "♎", "♏", "♐", "♑", "♒", "♓"];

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

const norm360 = (deg: number) => ((deg % 360) + 360) % 360;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

export function NatalChartWheel({ chart }: { chart: BirthChartResult }) {
  const cx = 180;
  const cy = 180;
  const rOuter = 168;
  const rZodiacInner = 140;
  const rHouseRing = 110;
  const rAspectRing = 72;

  // Ascendant sits at 9 o'clock; longitude increases counter-clockwise.
  const asc = chart.houses.length === 12 ? chart.houses[0] : 0;
  const toAngle = (lon: number) => norm360(270 - (lon - asc));

  // Spread planets that sit close together so glyphs do not collide.
  const ordered = [...chart.planets].sort((a, b) => a.longitude - b.longitude);
  const display = new Map<string, number>();
  let previousDisplay = -Infinity;
  for (const planet of ordered) {
    const next = Math.max(planet.longitude, previousDisplay + 9);
    display.set(planet.planet, next);
    previousDisplay = next;
  }

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 360 360"
        className="w-full max-w-[330px] select-none"
        role="img"
        aria-label={`Natal chart wheel, ${chart.system} system, ascendant ${chart.ascendantSign ?? "unknown"}`}
      >
        <circle cx={cx} cy={cy} r={rOuter} fill="var(--surface)" stroke="var(--border)" strokeWidth="1" />
        <circle cx={cx} cy={cy} r={rZodiacInner} fill="none" stroke="var(--border)" strokeWidth="1" />
        <circle cx={cx} cy={cy} r={rHouseRing} fill="none" stroke="var(--border)" strokeWidth="0.8" />
        <circle cx={cx} cy={cy} r={rAspectRing} fill="none" stroke="var(--border)" strokeWidth="0.6" />

        {ZODIAC_GLYPHS.map((glyph, index) => {
          const start = toAngle(index * 30);
          const mid = toAngle(index * 30 + 15);
          const inner = polarToCartesian(cx, cy, rZodiacInner, start);
          const outer = polarToCartesian(cx, cy, rOuter, start);
          const label = polarToCartesian(cx, cy, (rOuter + rZodiacInner) / 2, mid);
          return (
            <g key={glyph}>
              <line x1={inner.x} y1={inner.y} x2={outer.x} y2={outer.y} stroke="var(--border)" strokeWidth="0.7" />
              <text
                x={label.x}
                y={label.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="13"
                fill="var(--muted)"
              >
                {glyph}
              </text>
            </g>
          );
        })}

        {chart.houses.map((cusp, index) => {
          const angle = toAngle(cusp);
          const inner = polarToCartesian(cx, cy, rAspectRing, angle);
          const outer = polarToCartesian(cx, cy, rZodiacInner, angle);
          const isAxis = index % 3 === 0;
          const label = polarToCartesian(cx, cy, (rHouseRing + rAspectRing) / 2, toAngle(cusp + 15));
          return (
            <g key={`house-${index}`}>
              <line
                x1={inner.x}
                y1={inner.y}
                x2={outer.x}
                y2={outer.y}
                stroke={isAxis ? "var(--text)" : "var(--border)"}
                strokeWidth={isAxis ? 1.1 : 0.6}
                strokeOpacity={isAxis ? 0.7 : 1}
              />
              <text
                x={label.x}
                y={label.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="8.5"
                fill="var(--muted)"
              >
                {index + 1}
              </text>
            </g>
          );
        })}

        {chart.aspects.slice(0, 16).map((aspect, index) => {
          const a = chart.planets.find((p) => p.planet === aspect.planetA);
          const b = chart.planets.find((p) => p.planet === aspect.planetB);
          if (!a || !b) return null;
          const from = polarToCartesian(cx, cy, rAspectRing, toAngle(a.longitude));
          const to = polarToCartesian(cx, cy, rAspectRing, toAngle(b.longitude));
          const supportive = aspect.aspect === "Trine" || aspect.aspect === "Sextile";
          const testing = aspect.aspect === "Square" || aspect.aspect === "Opposition";
          return (
            <line
              key={`aspect-${index}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              stroke={supportive ? "var(--accent)" : testing ? "var(--gold)" : "var(--text-soft)"}
              strokeWidth="0.8"
              strokeOpacity="0.55"
            />
          );
        })}

        {chart.planets.map((planet) => {
          const angle = toAngle(display.get(planet.planet) ?? planet.longitude);
          const point = polarToCartesian(cx, cy, (rZodiacInner + rHouseRing) / 2, angle);
          return (
            <g key={planet.planet}>
              <circle cx={point.x} cy={point.y} r="10" fill="var(--surface)" stroke="var(--border)" strokeWidth="0.7" />
              <text
                x={point.x}
                y={point.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize="11"
                fill="var(--text)"
              >
                {PLANET_GLYPHS[planet.planet] ?? planet.planet.slice(0, 2)}
              </text>
            </g>
          );
        })}

        {chart.houses.length === 12 ? (
          <text
            x={polarToCartesian(cx, cy, rOuter - 9, 270).x}
            y={polarToCartesian(cx, cy, rOuter - 9, 270).y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="7.5"
            fontWeight="700"
            fill="var(--accent)"
          >
            ASC
          </text>
        ) : null}
      </svg>
    </div>
  );
}
