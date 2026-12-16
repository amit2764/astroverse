"use client";

import React from "react";

/** The classical glyph for each of the nine, so a planet list can be scanned
 *  without reading it. Ketu has no separate sign: it is the descending node. */
const GLYPH: Record<string, string> = {
  Sun: "☉",
  Moon: "☽",
  Mercury: "☿",
  Venus: "♀",
  Mars: "♂",
  Jupiter: "♃",
  Saturn: "♄",
  Rahu: "☊",
  Ketu: "☋",
};

export function planetGlyph(planet: string): string {
  return GLYPH[planet] ?? "·";
}

export function PlanetGlyph({ planet }: { planet: string }) {
  return (
    <span className="planet-badge" aria-hidden>
      {planetGlyph(planet)}
    </span>
  );
}
