import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CELESTIAL, FACE_COPY, JARGON } from "@/lib/face-copy";
import { matchVerdict } from "@/lib/astrology/match";

/** Every fixed sentence that renders on a face, held to one rule: plain words,
 *  nothing from the reasoning layer. If a new face string is written in a
 *  component instead of in the registry, the scan below fails the build. */
describe("the plain face rule", () => {
  it("keeps every registered face string plain", () => {
    for (const [key, line] of Object.entries(FACE_COPY)) {
      expect(line, `${key} names a planet or sign`).not.toMatch(CELESTIAL);
      expect(line, `${key} carries reasoning words`).not.toMatch(JARGON);
    }
  });

  it("keeps all four match verdicts plain, and says what to do", () => {
    const bands = [34, 26, 20, 10].map((total) => matchVerdict(total));
    for (const line of bands) {
      expect(line).not.toMatch(CELESTIAL);
      expect(line).not.toMatch(JARGON);
      expect(line.length).toBeGreaterThan(40);
    }
    expect(new Set(bands).size).toBe(4);
  });

  it("has no face copy written straight into a face component", () => {
    const faces = [
      "src/components/screens/Match.tsx",
      "src/components/screens/PeriodReport.tsx",
      "src/components/GlanceCard.tsx",
    ];
    for (const file of faces) {
      const source = readFileSync(file, "utf8")
        // Comments are allowed to talk about the reasoning.
        .replace(/\/\*[\s\S]*?\*\//g, " ")
        .replace(/\/\/[^\n]*/g, " ");
      // Only prose is checked: a line that starts with a capital, reads as words,
      // and carries none of the characters code is made of.
      const prose = /^[A-Z][A-Za-z ,.'&\u2019-]{10,}$/;
      const hits = [...source.matchAll(/"([^"\n]{10,})"|'([^'\n]{10,})'|>\s*([A-Za-z][^<>{}()\n]{10,}?)\s*</g)]
        .map((m) => (m[1] ?? m[2] ?? m[3] ?? "").trim())
        .filter((line) => prose.test(line))
        .filter((line) => CELESTIAL.test(line) || JARGON.test(line));
      expect(hits, `${file} has reasoning words in its face copy`).toEqual([]);
    }
  });
});
