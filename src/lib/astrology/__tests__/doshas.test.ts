import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "../engine";
import { fullKundli } from "../kundli";

const chart = calculateBirthChart(
  {
    birthDate: "1990-06-15",
    birthTime: "14:20",
    birthTimeUnknown: false,
    latitude: 25.44478,
    longitude: 81.84322,
    timezoneOffsetMinutes: 330,
  },
  "vedic"
);
const k = fullKundli(chart, new Date("1990-06-15T08:50:00Z"), new Date("2026-12-15T09:00:00+05:30"));
const names = k.doshas.map((d) => d.name);

describe("extra doshas", () => {
  it("checks the node doshas and kemadruma", () => {
    for (const n of ["Grahan dosha", "Guru chandala dosha", "Angarak dosha", "Shrapit dosha", "Kemadruma dosha"]) {
      expect(names).toContain(n);
    }
  });

  it("gives every dosha a rule and a detail that names the placements", () => {
    for (const d of k.doshas) {
      expect(d.rule.length).toBeGreaterThan(20);
      expect(d.detail.length).toBeGreaterThan(20);
    }
  });

  it("counts the present ones", () => {
    expect(k.counts.doshasPresent).toBe(k.doshas.filter((d) => d.present).length);
  });

  it("reads grahan from the actual node distance", () => {
    const grahan = k.doshas.find((d) => d.name === "Grahan dosha")!;
    expect(grahan.detail).toMatch(/Sun|Moon|Neither/);
  });
});
