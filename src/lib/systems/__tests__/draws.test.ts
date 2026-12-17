import { beforeEach, describe, expect, it } from "vitest";
import { calculateBirthChart } from "@/lib/astrology/engine";
import { clearDraw, drawKindOf, drawSeed, seededRandom } from "@/lib/draws";
import { drawSpread, drawTarotCards } from "@/lib/tarot/deck";
import { CELTIC_POSITIONS, celticCrossReading, yesNoReading } from "../content-spreads";
import { castYarrowHexagram, drawRunes, ichingReading, runesReading } from "../content-oracles";
import { getTopic, tarotReading } from "../readings";

/**
 * A draw has to stick. If the comparison screen redraws the cards every time it opens,
 * the verdict of one method flips and the consensus count at the top moves under the
 * reader. These checks hold the stored draw and the count it produces still.
 */

const memory = new Map<string, string>();
beforeEach(() => {
  memory.clear();
  (globalThis as unknown as { window: unknown }).window = {
    localStorage: {
      getItem: (key: string) => memory.get(key) ?? null,
      setItem: (key: string, value: string) => void memory.set(key, value),
      removeItem: (key: string) => void memory.delete(key),
    },
  };
});

const amit = {
  birthDate: "1994-12-19",
  birthTime: "08:42",
  birthTimeUnknown: false,
  latitude: 25.44478,
  longitude: 81.84322,
  timezoneOffsetMinutes: 330,
};
const chart = calculateBirthChart(amit, "western");
const now = new Date("2026-12-17T15:00:00Z");

const names = (cards: Array<{ name: string; reversed: boolean }>) =>
  cards.map((c) => `${c.name}${c.reversed ? " reversed" : ""}`);

describe("a draw sticks", () => {
  it("keeps the seed a question's draw was made with", () => {
    const first = drawSeed("marriage", "tarot", now);
    const again = drawSeed("marriage", "tarot", now);
    expect(again).toBe(first);
    // A different question is a different draw.
    expect(drawSeed("money", "tarot", now)).not.toBe(first);
  });

  it("forgets the draw only when it is cleared", () => {
    const first = drawSeed("marriage", "iching", now);
    clearDraw("marriage", "iching");
    const next = drawSeed("marriage", "iching", now);
    expect(memory.has("astroverse.draws.v1")).toBe(true);
    // A new seed is astronomically unlikely to land on the old one.
    expect(next).not.toBe(first);
  });

  it("reproduces the same cards from the same seed, and different cards from another", () => {
    const a = seededRandom(4242);
    const b = seededRandom(4242);
    expect(names(drawTarotCards("three_card", a))).toEqual(names(drawTarotCards("three_card", b)));
    expect(names(drawSpread(CELTIC_POSITIONS, seededRandom(99)))).toEqual(
      names(drawSpread(CELTIC_POSITIONS, seededRandom(99)))
    );
    expect(drawRunes(3, seededRandom(7)).map((r) => r.index)).toEqual(drawRunes(3, seededRandom(7)).map((r) => r.index));
    expect(castYarrowHexagram(seededRandom(11)).primary).toBe(castYarrowHexagram(seededRandom(11)).primary);
  });

  it("knows which systems draw at all", () => {
    expect(drawKindOf("tarot")).toBe("tarot");
    expect(drawKindOf("celtic")).toBe("celtic");
    expect(drawKindOf("yesno")).toBe("yesno");
    expect(drawKindOf("iching")).toBe("iching");
    expect(drawKindOf("runes")).toBe("runes");
    expect(drawKindOf("vedic")).toBeNull();
    expect(drawKindOf("jaimini")).toBeNull();
  });

  it("gives the same lean counts on two consecutive renders of the same question", () => {
    const topic = getTopic("marriage");
    const render = () => {
      const counts = { supportive: 0, mixed: 0, challenging: 0 };
      const leans = [
        tarotReading(chart, topic, drawTarotCards("three_card", seededRandom(drawSeed("marriage", "tarot", now)))).verdict?.lean,
        celticCrossReading(chart, topic, drawSpread(CELTIC_POSITIONS, seededRandom(drawSeed("marriage", "celtic", now)))).verdict?.lean,
        yesNoReading(topic, drawSpread(["The answer"], seededRandom(drawSeed("marriage", "yesno", now)))).verdict?.lean,
        ichingReading(topic, castYarrowHexagram(seededRandom(drawSeed("marriage", "iching", now)))).verdict?.lean,
        runesReading(topic, drawRunes(3, seededRandom(drawSeed("marriage", "runes", now)))).verdict?.lean,
      ];
      for (const lean of leans) if (lean) counts[lean] += 1;
      return counts;
    };
    const first = render();
    const second = render();
    expect(second).toEqual(first);
    // And the draws themselves are the same cards, not merely the same count.
    expect(
      names(drawTarotCards("three_card", seededRandom(drawSeed("marriage", "tarot", now))))
    ).toEqual(names(drawTarotCards("three_card", seededRandom(drawSeed("marriage", "tarot", now)))));
  });
});
