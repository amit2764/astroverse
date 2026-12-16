import { describe, expect, it } from "vitest";
import { glossaryLabel, startsSentence } from "../glossary";

describe("glossary link labels", () => {
  it("lowercases an ordinary word in the middle of a sentence", () => {
    expect(glossaryLabel("house", false)).toBe("house");
    expect(glossaryLabel("upright", false)).toBe("upright");
    expect(glossaryLabel("spread", false)).toBe("spread");
    expect(glossaryLabel("tropical", false)).toBe("tropical zodiac");
  });

  it("keeps the name's capital in the middle of a sentence", () => {
    expect(glossaryLabel("lagna", false)).toBe("Lagna");
    expect(glossaryLabel("mahadasha", false)).toBe("Mahadasha");
    expect(glossaryLabel("karakamsa", false)).toBe("Karakamsa");
    expect(glossaryLabel("nakshatra", false)).toBe("Nakshatra");
    expect(glossaryLabel("tarot", false)).toBe("Tarot");
  });

  it("gives a link that opens a sentence its capital", () => {
    expect(glossaryLabel("house", true)).toBe("House");
    expect(glossaryLabel("upright", true)).toBe("Upright");
  });

  it("falls back to the id when the glossary has no entry", () => {
    expect(glossaryLabel("not-a-term", false)).toBe("not-a-term");
  });

  it("recognises where a sentence starts", () => {
    expect(startsSentence("")).toBe(true);
    expect(startsSentence("   ")).toBe(true);
    expect(startsSentence("The seventh house. ")).toBe(true);
    expect(startsSentence("one card, ")).toBe(false);
    expect(startsSentence("reversed and ")).toBe(false);
  });
});
