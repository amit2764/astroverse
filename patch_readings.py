p = "src/lib/systems/readings.ts"
s = open(p).read()

s = s.replace(
'''import { vedicNoTimeSections, vedicSections } from "./content-vedic";''',
'''import { beneficHits, sadeSatiNow, vedicNoTimeSections, vedicSections } from "./content-vedic";''')

s = s.replace(
'''  if (sub.lord === houseLordName) score += 2;
  if (dasha.lord === houseLordName) score += 1;''',
'''  if (sub.lord === houseLordName) score += 2;
  if (dasha.lord === houseLordName) score += 1;
  // Sade Sati's peak is Saturn over the natal Moon, the classical strain on the Moon's
  // matters, so it counts against the matter rather than being mentioned and ignored.
  const sadeSati = sadeSatiNow(sidereal, now);
  if (sadeSati?.phase === "peak") score -= 1;''')

s = s.replace(
'''  const window = matterWindow(sidereal, birthUtc, now, houseLordName);
  const verdict = composeVerdict({''',
'''  // Two real windows can open this matter: the stretch the cycle hands to the planet
  // that carries it, and the weeks around a benefic passage over the cusp that rules it.
  // The reader gets whichever comes first, because that is the one he can act on.
  const cycleWindow = matterWindow(sidereal, birthUtc, now, houseLordName);
  const beneficWindow = (() => {
    const hit = beneficHits(sidereal, topic, now, 24).find(
      (h) => h.target === `${wordOrdinal(primary)} house cusp` && h.tone === "supportive"
    );
    return hit
      ? windowAround(new Date(hit.when), 10, "the weeks around a benefic passage over the point that rules this matter.")
      : null;
  })();
  const window = [cycleWindow, beneficWindow]
    .filter((w): w is VerdictWindow => Boolean(w))
    .sort((a, b) => a.from.localeCompare(b.from))[0] ?? null;
  const verdict = composeVerdict({''')

open(p, "w").write(s)
print("patched readings")
