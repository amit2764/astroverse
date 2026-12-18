import { describe, expect, it } from "vitest";
import { distinctLines, rulingOf, type Vote } from "../compare";
import { allReadingsFor } from "./field";

/** A field of votes, built from counts rather than typed out one by one. */
function field(yes: number, hold: number, no: number, mixed = 0): Vote[] {
  const votes: Vote[] = [];
  for (let i = 0; i < yes; i += 1) votes.push({ label: `Yes ${i + 1}`, pill: "YES" });
  for (let i = 0; i < hold; i += 1) votes.push({ label: `Hold ${i + 1}`, pill: "HOLD" });
  for (let i = 0; i < no; i += 1) votes.push({ label: `No ${i + 1}`, pill: "NO" });
  for (let i = 0; i < mixed; i += 1) votes.push({ label: `Mixed ${i + 1}`, pill: "MIXED" });
  return votes;
}

describe("the ruling", () => {
  it("rules on his own field: 7 yes, 7 hold, 1 no is a hold, not a hedge", () => {
    const ruling = rulingOf(field(7, 7, 1), "marriage");
    expect(ruling.band).toBe("hold");
    expect(ruling.pill).toBe("HOLD - Wait");
    expect(ruling.kicker).toBe("Split field");
    expect(ruling.tieBreak).toBe(true);
    expect(ruling.valid).toBe(15);
    expect(ruling.threshold).toBe(8);
    // The sentence says what happened and why the tie broke that way.
    expect(ruling.bottomLine).toContain("no side had half of the 15");
    expect(ruling.bottomLine).toContain("the 8 methods that block outnumber the 7");
    // The rule itself is on the card, in words a reader can check.
    expect(ruling.ruleLine).toContain("a side needs 8 of 15 to rule alone");
    expect(ruling.ruleLine).toContain("the side that blocks carries it");
    expect(ruling.deciding.startsWith("Hold and no carry it:")).toBe(true);
  });

  it("gives a majority its own word without a tie-break", () => {
    const hold = rulingOf(field(6, 8, 1), "money");
    expect(hold.band).toBe("hold");
    expect(hold.kicker).toBe("Clear majority");
    expect(hold.ruleLine).toBeNull();
    expect(hold.bottomLine).toContain("8 of the 15 methods say wait");

    const yes = rulingOf(field(9, 6, 0), "business");
    expect(yes.band).toBe("yes");
    expect(yes.pill).toBe("YES - Favoured");
    expect(yes.bottomLine).toContain("9 of the 15 methods favour it");

    const no = rulingOf(field(4, 3, 8), "career");
    expect(no.band).toBe("no");
    expect(no.pill).toBe("NO - Against");
    expect(no.bottomLine).toContain("8 of the 15 methods are against");
  });

  it("never reads a split as permission to act", () => {
    // Every shape of split, including the one where yes is the largest single block.
    for (const [yes, hold, no] of [
      [7, 5, 3],
      [6, 6, 3],
      [5, 4, 6],
      [6, 5, 4],
    ] as const) {
      const ruling = rulingOf(field(yes, hold, no), "family");
      expect(ruling.band, `${yes}/${hold}/${no}`).not.toBe("yes");
      expect(ruling.tieBreak).toBe(true);
    }
    // The largest single block still loses when more methods block than favour.
    expect(rulingOf(field(7, 5, 3), "family").band).toBe("hold");
    // No against a larger hold reads no.
    expect(rulingOf(field(5, 4, 6), "family").band).toBe("no");
  });

  it("sends a level hold and no to hold, because waiting can be undone", () => {
    const ruling = rulingOf(field(5, 5, 5), "study");
    expect(ruling.band).toBe("hold");
    expect(ruling.ruleLine).toContain("waiting can be undone");
  });

  it("has nothing to rule on when no method takes a side", () => {
    const ruling = rulingOf(field(0, 0, 0, 4), "health");
    expect(ruling.band).toBe("none");
    expect(ruling.pill).toBe("NO RULING");
    expect(ruling.counts.mixed).toBe(4);
    expect(ruling.bottomLine).toContain("nothing to rule on");
  });

  it("rules a single vote", () => {
    const ruling = rulingOf(field(1, 0, 0), "study");
    expect(ruling.band).toBe("yes");
    expect(ruling.threshold).toBe(1);
    expect(ruling.ruleLine).toBeNull();
  });

  it("names the methods that carry it, and never invents one", () => {
    const votes: Vote[] = [
      { label: "Western", pill: "CAUTION" },
      { label: "Vedic", pill: "HOLD" },
      { label: "Tarot", pill: "YES" },
    ];
    const ruling = rulingOf(votes, "marriage");
    expect(ruling.sides.hold).toEqual(["Western", "Vedic"]);
    expect(ruling.deciding).toContain("Western and Vedic");
    // The action rule comes from the topic's own next step, not a generic sentence.
    expect(ruling.thisWeek.length).toBeGreaterThan(10);
    expect(ruling.defer).toContain("commitment");
  });
});

describe("one line per method", () => {
  it("never prints the same sentence twice, even when two methods answer alike", () => {
    const lines = distinctLines([
      { key: "western", label: "Western", pill: "CAUTION", headline: "Cancer for marriage - Moon sets the pace." },
      { key: "vedic", label: "Vedic", pill: "CAUTION", headline: "Cancer for marriage - Moon holds the period." },
      { key: "tarot", label: "Tarot", pill: "YES", headline: "Death - a prompt, not a forecast." },
    ]);
    expect(lines.western).toBe("Cancer for marriage - Moon sets the pace.");
    expect(lines.vedic).not.toBe(lines.western);
    expect(lines.vedic.toLowerCase()).not.toContain("sets the pace");
    expect(new Set(Object.values(lines)).size).toBe(3);
  });

  it("falls through to what a repeated method adds, and never leaves a row blank", () => {
    const lines = distinctLines([
      { key: "a", label: "Alpha", pill: "HOLD", headline: "Nothing settles yet - the ground is the work." },
      { key: "b", label: "Beta", pill: "HOLD", headline: "Nothing settles yet - the ground is the work.", when: "Likely 4 Mar - 2 Apr 2027." },
      { key: "c", label: "Gamma", pill: "HOLD", headline: "Nothing settles yet - the ground is the work.", when: "Likely 4 Mar - 2 Apr 2027." },
      { key: "d", label: "Delta", pill: "NO" },
    ]);
    expect(lines.b).toBe("Likely 4 Mar - 2 Apr 2027.");
    expect(lines.c).toBe("Gamma says hold.");
    expect(lines.d).toBe("Delta says no.");
    expect(new Set([lines.a, lines.b]).size).toBe(2);
  });

  it("holds up on the real field: every method gets a line, no two the same", () => {
    for (const topicId of ["marriage", "money", "career"]) {
      const readings = allReadingsFor(topicId);
      const lines = distinctLines(
        readings.map((r) => ({
          key: r.system,
          label: r.systemLabel,
          pill: r.verdict!.pill,
          headline: r.verdict!.headline,
          when: r.verdict!.when,
          basis: r.verdict!.basis,
          takeaway: r.verdict!.takeaway,
          answer: r.answer,
        }))
      );
      const values = readings.map((r) => lines[r.system]);
      expect(values.every((line) => line.length > 0)).toBe(true);
      expect(new Set(values).size, topicId).toBe(values.length);
      // Nothing runs off a phone row: two lines of 15px is the cap.
      expect(values.every((line) => line.length <= 162)).toBe(true);
    }
  });
});
