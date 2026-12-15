import { describe, expect, it } from "vitest";
import { panchangFor, HORA_ORDER, DAY_LORDS } from "../panchang";

const p = panchangFor(new Date(Date.UTC(2026, 11, 15)), 25.44478, 81.84322, 330);

describe("hora", () => {
  it("gives twelve day hours and twelve night hours", () => {
    expect(p.hora).toHaveLength(24);
    expect(p.hora.filter((h) => !h.night)).toHaveLength(12);
    expect(p.hora.filter((h) => h.night)).toHaveLength(12);
  });

  it("starts the day on its own lord and then follows the sequence", () => {
    const weekday = new Date(Date.UTC(2026, 11, 15)).getUTCDay();
    expect(p.hora[0].lord).toBe(DAY_LORDS[weekday]);
    for (let i = 1; i < 24; i++) {
      const prev = HORA_ORDER.indexOf(p.hora[i - 1].lord);
      expect(p.hora[i].lord).toBe(HORA_ORDER[(prev + 1) % 7]);
    }
  });

  it("keeps the hours contiguous from sunrise to the next sunrise", () => {
    expect(p.hora[0].start).toBe(p.sunrise);
    for (let i = 1; i < 24; i++) expect(p.hora[i].start).toBe(p.hora[i - 1].end);
    // The last night hour ends at tomorrow's sunrise, a minute off today's.
    expect(p.hora[23].end).toMatch(/^\d{2}:\d{2}$/);
    expect(p.hora[23].end > p.hora[23].start).toBe(true);
  });
});
