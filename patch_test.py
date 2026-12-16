p = "src/lib/systems/__tests__/reference.test.ts"
s = open(p).read()

s = s.replace(
'''import { castHexagram, castYarrowHexagram } from "@/lib/systems/content-oracles";''',
'''import { castHexagram, castYarrowHexagram } from "@/lib/systems/content-oracles";
import { beneficHits, sadeSatiNow } from "@/lib/systems/content-vedic";
import { getTopic } from "@/lib/systems/readings";
import { saturnSignIndex } from "@/lib/astrology/sadesati";
import { longitudeOf } from "@/lib/astrology/timing";
import * as Astronomy from "astronomy-engine";''')

s += '''
describe("Vedic benefic transits and Sade Sati are computed, not asserted", () => {
  const birth = {
    birthDate: "1994-12-19", birthTime: "08:42", birthTimeUnknown: false,
    latitude: 25.44478, longitude: 81.84322, timezoneOffsetMinutes: 330,
  };
  const sidereal = calculateBirthChart(birth, "vedic");
  const now = new Date("2026-12-16T00:00:00Z");
  const ayanamsa = sidereal.ayanamsaDegrees ?? 0;

  it("each benefic passage is a real aspect to the cusp it names", () => {
    const hits = beneficHits(sidereal, getTopic("marriage"), now, 24);
    expect(hits.length).toBeGreaterThan(0);
    const angles: Record<string, number> = { conjunction: 0, sextile: 60, square: 90, trine: 120, opposition: 180 };
    for (const hit of hits.slice(0, 6)) {
      const when = new Date(`${hit.when}T12:00:00Z`);
      const body = hit.planet === "Venus" ? Astronomy.Body.Venus : Astronomy.Body.Jupiter;
      const longitude = longitudeOf(body, when);
      const target =
        hit.target === "Moon"
          ? sidereal.planets.find((p) => p.planet === "Moon")!.longitude
          : hit.target === "ascendant"
            ? sidereal.houses[0]
            : sidereal.houses[getTopic("marriage").houses[0] - 1];
      let diff = Math.abs(longitude - (target + ayanamsa));
      if (diff > 180) diff = 360 - diff;
      const want = angles[hit.aspect.toLowerCase()];
      // The hit is bisected to the second; this samples noon of the same day, so the
      // slack below is a day of motion, not tolerance on the aspect.
      expect(Math.abs(diff - want), `${hit.planet} ${hit.aspect} ${hit.target} on ${hit.when}`).toBeLessThan(1.5);
    }
  });

  it("the Sade Sati phase is the sign Saturn is actually in", () => {
    // His Moon is in Gemini, so Saturn's passage over Taurus, Gemini and Cancer is the
    // Sade Sati. Saturn was in that band in the early 2000s.
    const during = sadeSatiNow(sidereal, new Date("2001-06-01T00:00:00Z"));
    expect(during).not.toBeNull();
    const middle = new Date(`${during!.start}T00:00:00Z`);
    expect(["Taurus", "Gemini", "Cancer"]).toContain(during!.sign);
    expect(saturnSignIndex(new Date(`${during!.start}T12:00:00Z`))).toBe(
      ["Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo", "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces"].indexOf(during!.sign)
    );
    expect(middle.getTime()).toBeLessThanOrEqual(new Date("2001-06-01T00:00:00Z").getTime());
    // And today he is outside it, which is why the reading has no Sade Sati section.
    expect(sadeSatiNow(sidereal, now)).toBeNull();
  });
});
'''

open(p, "w").write(s)
print("ok")
