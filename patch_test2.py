p = "src/lib/systems/__tests__/verdict.test.ts"
s = open(p).read()

s = s.replace(
'''  it("composes a verdict from a lean without a date when a method has none", () => {''',
'''  it("carries the wait in the pill when the only opening is years out", () => {
    const far = composeVerdict({
      topicId: "marriage",
      lean: "supportive",
      window: { from: "2034-11-16", to: "2036-02-10", label: "a stretch the running cycle favours for this matter." },
    });
    expect(far.pill).toBe("LEAN YES, BUT NOT YET");
    // The pill carries the wait and the timing bullet carries the date, so the card never
    // prints the same date twice.
    expect(far.qualifier).not.toMatch(/\\d{4}/);
    expect(far.actions[0].text).toContain("2034");
    const near = composeVerdict({
      topicId: "marriage",
      lean: "supportive",
      window: { from: new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10), to: new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10), label: "a stretch." },
    });
    expect(near.pill).toBe("LEAN YES");
  });

  it("never shows a lean yes whose only window is more than a year away, on any method or question", () => {
    const offenders: string[] = [];
    const year = 365 * 86400000;
    for (const topic of TOPICS) {
      for (const reading of allReadings(topic.id)) {
        const verdict = reading.verdict as ReadingVerdict;
        const startsLater = verdict.window
          ? new Date(`${verdict.window.from}T00:00:00Z`).getTime() - now.getTime() > year
          : false;
        if (verdict.lean === "supportive" && startsLater && verdict.pill === "LEAN YES") {
          offenders.push(`${reading.system}/${topic.id}`);
        }
        if (verdict.lean === "supportive" && startsLater && verdict.pill !== "LEAN YES, BUT NOT YET") {
          offenders.push(`${reading.system}/${topic.id} pill ${verdict.pill}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("does not print the same date in the pill clause and the timing bullet", () => {
    const offenders: string[] = [];
    for (const topic of TOPICS) {
      for (const reading of allReadings(topic.id)) {
        const verdict = reading.verdict as ReadingVerdict;
        const years = (text: string) => (text.match(/\\b20\\d{2}\\b/g) ?? []);
        const shared = years(verdict.qualifier).filter((y) => years(verdict.actions[0].text).includes(y));
        if (shared.length) offenders.push(`${reading.system}/${topic.id}: ${shared.join(",")}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("composes a verdict from a lean without a date when a method has none", () => {''')

open(p, "w").write(s)
print("ok")
