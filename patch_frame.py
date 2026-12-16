p = "src/lib/systems/content-vedic.ts"
s = open(p).read()

s = s.replace(
'''  const points: Array<{ name: string; longitude: number }> = [];
  if (sidereal.houses.length === 12) {
    points.push({ name: `${wordOrdinal(topic.houses[0])} house cusp`, longitude: sidereal.houses[topic.houses[0] - 1] });
    points.push({ name: "ascendant", longitude: sidereal.houses[0] });
  }
  const moon = sidereal.planets.find((p) => p.planet === "Moon");
  if (moon) points.push({ name: "Moon", longitude: moon.longitude });''',
'''  // The transit positions this compares against are tropical, so the sidereal points are
  // brought back to the tropical frame with the ayanamsa. Over a two-year window the
  // ayanamsa itself moves about 0.03 degrees, which is far inside the aspect orbs.
  const ayanamsa = sidereal.ayanamsaDegrees ?? 0;
  const toTropical = (longitude: number) => (((longitude + ayanamsa) % 360) + 360) % 360;
  const points: Array<{ name: string; longitude: number }> = [];
  if (sidereal.houses.length === 12) {
    points.push({ name: `${wordOrdinal(topic.houses[0])} house cusp`, longitude: toTropical(sidereal.houses[topic.houses[0] - 1]) });
    points.push({ name: "ascendant", longitude: toTropical(sidereal.houses[0]) });
  }
  const moon = sidereal.planets.find((p) => p.planet === "Moon");
  if (moon) points.push({ name: "Moon", longitude: toTropical(moon.longitude) });''')

open(p, "w").write(s)
print("patched beneficHits frame")
