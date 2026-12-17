import { describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { resolveBirthMoment } from "@/lib/astrology/geo";
import { daySnapshot } from "@/lib/astrology/daily";
import { decisionsFor } from "@/lib/astrology/decisions";
import { moonVoidOfCourse } from "@/lib/astrology/moonvoc";
import { panchangFor } from "@/lib/astrology/panchang";

const resolved = resolveBirthMoment("1994-12-19", "08:42", "Asia/Kolkata");
const offset = resolved.offsetMinutes;
const input = {
  birthDate: "1994-12-19",
  birthTime: "08:42",
  birthTimeUnknown: false,
  latitude: 25.44478,
  longitude: 81.84322,
  timezoneOffsetMinutes: offset,
};
const chart = calculateBirthChart(input, "vedic");
const pad = (n: number) => String(n).padStart(2, "0");

/** The cards as the app builds them at a given instant. */
function at(iso: string) {
  const now = new Date(iso);
  const local = new Date(now.getTime() + offset * 60000);
  const wall = `${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`;
  const panchang = panchangFor(now, input.latitude, input.longitude, offset);
  const voc = moonVoidOfCourse(now);
  const vocUntil =
    voc.void && voc.ingressMs !== null
      ? new Date(voc.ingressMs + offset * 60000).toISOString().slice(11, 16)
      : null;
  const snapshot = daySnapshot(chart, now, chart.houses.length === 12, chart.ayanamsaDegrees ?? 0);
  const decisions = decisionsFor(chart, snapshot, panchang, now, wall, vocUntil);
  return { decisions, panchang, vocUntil, wall };
}

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

describe("a decision card's window", () => {
  it("never sits inside Rahu Kaal or the void stretch", () => {
    for (const day of ["2026-12-18", "2026-12-19", "2026-12-20", "2026-12-22", "2026-12-23"]) {
      const { decisions, panchang, vocUntil } = at(`${day}T05:30:00.000Z`);
      for (const d of decisions) {
        if (!d.window) continue;
        const start = minutes(d.window.start);
        const end = minutes(d.window.end);
        expect(end).toBeGreaterThan(start);
        if (panchang.rahuKaal) {
          const rs = minutes(panchang.rahuKaal.start);
          const re = minutes(panchang.rahuKaal.end);
          expect(end <= rs || start >= re).toBe(true);
        }
        if (vocUntil) expect(start).toBeGreaterThanOrEqual(minutes(vocUntil));
      }
    }
  });

  it("gives every go a stretch it can name on its face", () => {
    for (const day of ["2026-12-18", "2026-12-19", "2026-12-20", "2026-12-22"]) {
      for (const d of at(`${day}T05:30:00.000Z`).decisions) {
        if (d.verdict !== "Yes") continue;
        expect(d.window).not.toBeNull();
        expect(d.plain).toContain(d.window!.start);
        expect(d.plain).toContain(d.window!.end);
      }
    }
  });

  it("holds off instead of going when the daylight is blocked", () => {
    // 17 December 2026: the Moon perfects its last aspect before the sign change at
    // 11:13 and does not reach the next sign until 20:04, so the whole daylight is
    // void, and Rahu Kaal takes 13:17 to 14:36 out as well.
    const { decisions, vocUntil, panchang } = at("2026-12-17T06:20:00.000Z");
    expect(vocUntil).toBe("20:04");
    expect(panchang.rahuKaal?.start).toBe("13:17");
    const sign = decisions.find((d) => d.id === "sign")!;
    expect(sign.window).toBeNull();
    expect(sign.verdict).toBe("Hold");
    expect(sign.plain).toContain("20:04");
    for (const d of decisions) {
      if (!d.window) expect(d.verdict).not.toBe("Yes");
    }
  });

  it("does not change verdict because the screen was opened five minutes later", () => {
    const a = at("2026-12-22T05:30:00.000Z").decisions;
    const b = at("2026-12-22T05:35:00.000Z").decisions;
    expect(a.map((d) => [d.id, d.verdict, d.window?.start, d.window?.end])).toEqual(
      b.map((d) => [d.id, d.verdict, d.window?.start, d.window?.end])
    );
  });
});

describe("the void of course", () => {
  it("starts at the aspect that perfects, not an hour after it", () => {
    // The Moon's last applying square to the Sun perfects at 05:43Z.
    expect(moonVoidOfCourse(new Date("2026-12-17T05:30:00.000Z")).void).toBe(false);
    expect(moonVoidOfCourse(new Date("2026-12-17T05:50:00.000Z")).void).toBe(true);
  });

  it("reports the same ingress whichever moment it is asked", () => {
    const early = moonVoidOfCourse(new Date("2026-12-17T06:20:00.000Z"));
    const late = moonVoidOfCourse(new Date("2026-12-17T07:40:00.000Z"));
    expect(early.ingressMs).toBe(late.ingressMs);
    expect(new Date(early.ingressMs! + offset * 60000).toISOString().slice(11, 16)).toBe("20:04");
  });
});
