import { ImageResponse } from "next/og";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { panchangFor } from "@/lib/astrology/panchang";
import { moonCardFor } from "@/lib/moon-lines";

/** The sky is read for the app's own place and offset, the same ones the app uses. */
const PLACE = { latitude: 25.44478, longitude: 81.84322, offsetMinutes: 330 };

/** A serif for the name and the Moon line, fetched once per process. If it cannot be
 *  fetched the card still draws, in the default face. */
let serifFont: ArrayBuffer | null | undefined;
async function serif(): Promise<ArrayBuffer | null> {
  if (serifFont !== undefined) return serifFont;
  try {
    const res = await fetch(
      "https://raw.githubusercontent.com/google/fonts/main/ofl/neuton/Neuton-Regular.ttf"
    );
    serifFont = res.ok ? await res.arrayBuffer() : null;
  } catch {
    serifFont = null;
  }
  return serifFont;
}

/** Nothing printed here comes from anywhere but the reading itself, and each field is
 *  capped so a long name or line cannot break the drawing. */
function clean(value: string | null, max: number): string {
  return (value ?? "").replace(/\s+/g, " ").trim().slice(0, max);
}

/** The twelve signs, so a sign index can be turned back into the word the card says. */
const ZODIAC = [
  "Aries", "Taurus", "Gemini", "Cancer", "Leo", "Virgo",
  "Libra", "Scorpio", "Sagittarius", "Capricorn", "Aquarius", "Pisces",
];

/** "Su:8,Me:9,Mo:3" -> { Sun: sign 8, ... } as a list of [name, signIndex]. */
function parsePlanets(raw: string | null): [string, number][] {
  const out: [string, number][] = [];
  for (const part of (raw ?? "").split(",")) {
    const [name, sign] = part.split(":");
    const s = Number(sign);
    if (!name || !Number.isInteger(s) || s < 0 || s > 11) continue;
    out.push([name.trim().slice(0, 2), s]);
  }
  return out;
}

/** A North Indian chart is a whole-sign chart: the ascendant's sign sits in the first
 *  house and every other sign follows in order, so a planet's house is its distance from
 *  the ascendant's sign. */
function byHouse(planets: [string, number][], asc: number): Record<number, string[]> {
  const out: Record<number, string[]> = {};
  for (const [name, sign] of planets) {
    const house = ((sign - asc + 12) % 12) + 1;
    out[house] = [...(out[house] ?? []), name];
  }
  return out;
}

const ANCHOR: [number, number][] = [
  [50, 27], [25, 14], [14, 27], [27, 50], [14, 73], [25, 86],
  [50, 73], [75, 86], [86, 73], [73, 50], [86, 27], [75, 14],
];

/** A North Indian chart: houses are fixed, the signs turn with the ascendant. The house a
 *  planet sits in is the house the reading used, not a drawing of one. Lines are SVG (the
 *  renderer draws shapes only), every word is placed as text over them. */
function Kundli({
  asc,
  planets,
  ink,
  accent,
  signInk,
}: {
  asc: number;
  planets: Record<number, string[]>;
  ink: string;
  accent: string;
  signInk: string;
}) {
  const size = 560;
  const at = (v: number) => (v / 100) * size;
  const signs = Array.from({ length: 12 }, (_, i) => ((asc + i) % 12) + 1);
  return (
    <div style={{ width: size, height: size, position: "relative", display: "flex" }}>
      <svg width={size} height={size} viewBox="0 0 100 100" style={{ position: "absolute", left: 0, top: 0 }}>
        <rect x="0.6" y="0.6" width="98.8" height="98.8" fill="none" stroke={ink} strokeWidth="0.55" />
        <line x1="0" y1="0" x2="100" y2="100" stroke={ink} strokeWidth="0.45" />
        <line x1="100" y1="0" x2="0" y2="100" stroke={ink} strokeWidth="0.45" />
        <polygon points="50,0 100,50 50,100 0,50" fill="none" stroke={ink} strokeWidth="0.45" />
      </svg>
      {ANCHOR.map(([x, y], i) => (
        <div
          key={`s${i}`}
          style={{
            position: "absolute",
            left: at(x) - 18,
            top: at(y) - 30,
            width: 36,
            display: "flex",
            justifyContent: "center",
            fontSize: 22,
            color: signInk,
          }}
        >
          {signs[i]}
        </div>
      ))}
      <div
        style={{
          position: "absolute",
          left: at(ANCHOR[0][0]) - 18,
          top: at(ANCHOR[0][1]) - 52,
          width: 36,
          display: "flex",
          justifyContent: "center",
          fontSize: 15,
          letterSpacing: 1,
          color: accent,
        }}
      >
        ASC
      </div>
      {Object.entries(planets).map(([house, list]) =>
        list.map((name, idx) => (
          <div
            key={`p${house}-${name}-${idx}`}
            style={{
              position: "absolute",
              left: at(ANCHOR[Number(house) - 1][0]) - 30,
              top: at(ANCHOR[Number(house) - 1][1]) - 8 + idx * 24,
              width: 60,
              display: "flex",
              justifyContent: "center",
              fontSize: 28,
              color: ink,
            }}
          >
            {name}
          </div>
        ))
      )}
    </div>
  );
}

const STARS = Array.from({ length: 90 }, (_, i) => {
  const a = Math.sin(i * 12.9898) * 43758.5453;
  const b = Math.sin(i * 78.233) * 12345.6789;
  return {
    x: Math.abs(a % 1) * 100,
    y: Math.abs(b % 1) * 100,
    r: 0.5 + Math.abs(a % 1) * 1.4,
    o: 0.25 + Math.abs(b % 1) * 0.6,
  };
});

export async function GET(req: NextRequest) {
  // Read per request: the card carries the day, so it must not be baked at build time.
  await cookies();
  const q = req.nextUrl.searchParams;
  const version = q.get("v") === "b" ? "b" : "a";
  const name = clean(q.get("n"), 24);
  const moon = clean(q.get("m"), 28);
  const asc = Math.min(11, Math.max(0, Number(q.get("asc") ?? 11) || 0));
  const placed = parsePlanets(q.get("p"));
  const planets = byHouse(placed, asc);

  // The words and the diagram are one fact. The Moon's sign is read off the same position
  // that draws Mo in a house, so a headline can never name a sign the chart does not show.
  // A card whose two halves disagree is refused rather than drawn: a wrong sign on a
  // forwardable image is worse than no image.
  const moonPlaced = placed.find(([mark]) => mark === "Mo")?.[1];
  const moonNamed = moon ? ZODIAC.find((sign) => sign.toLowerCase() === moon.toLowerCase()) : undefined;
  if (moonPlaced !== undefined && moonNamed && ZODIAC[moonPlaced] !== moonNamed) {
    console.warn(
      `share/card: refused a card whose headline said ${moonNamed} while the chart placed the Moon in ${ZODIAC[moonPlaced]}`
    );
    return new Response(JSON.stringify({ error: "The Moon sign does not match the chart." }), {
      status: 422,
      headers: { "content-type": "application/json" },
    });
  }
  const moonSign = moonPlaced !== undefined ? ZODIAC[moonPlaced] : moonNamed ?? "";
  /** The sentence is the Moon's own, written per sign and broken into its lines there, so
   *  no card falls back to a shared line with the sign swapped into it. */
  const moonCard = moonCardFor(moonSign);


  const now = new Date();
  const day = panchangFor(now, PLACE.latitude, PLACE.longitude, PLACE.offsetMinutes);
  const moonLine = `Your Moon is in ${moonSign || day.nakshatra.name}`;

  const font = await serif();
  const serifFamily = font ? "CardSerif" : "serif";
  const fonts = font ? [{ name: "CardSerif", data: font, style: "normal" as const }] : undefined;

  const night = version === "a";
  const paper = night ? "#12132b" : "#f2e8d5";
  const ink = night ? "#e8dcc4" : "#241f1a";
  const accent = night ? "#d8b56a" : "#8a6a2f";
  const chartInk = night ? "#c9a86a" : "#3a322a";
  // The sign numbers are the smallest type on the card, so they carry more contrast than
  // the accent rather than less: a phone shows them at about half this size.
  const signInk = night ? "#fffdf6" : "#4a3b22";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "space-between",
          background: night
            ? "linear-gradient(180deg, #1b1c3a 0%, #141530 45%, #0b0b18 100%)"
            : "linear-gradient(180deg, #f6eeda 0%, #f2e8d5 60%, #ebdfc6 100%)",
          color: ink,
          padding: "72px 70px 64px",
          fontFamily: serifFamily,
          position: "relative",
        }}
      >
        {night ? (
          <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1350, display: "flex" }}>
            {STARS.map((s, i) => (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: `${s.x}%`,
                  top: `${s.y}%`,
                  width: s.r * 2,
                  height: s.r * 2,
                  borderRadius: 99,
                  background: "#f6efdd",
                  opacity: s.o,
                }}
              />
            ))}
          </div>
        ) : (
          <div
            style={{
              position: "absolute",
              left: 28,
              top: 28,
              right: 28,
              bottom: 28,
              border: "1px solid #cbb98f",
              opacity: 0.55,
              display: "flex",
            }}
          />
        )}

        <div style={{ display: "flex", flexDirection: "column", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 24, letterSpacing: 8, color: accent }}>ASTROVERSE</div>
          {name ? (
            <div style={{ display: "flex", fontSize: 70, color: accent, marginTop: 14 }}>{name}</div>
          ) : null}
          <div
            style={{
              display: "flex",
              fontSize: moonCard?.headlineSize ?? 104,
              lineHeight: 1.02,
              marginTop: 8,
              textAlign: "center",
              maxWidth: 940,
              color: night ? "#fffaf0" : ink,
            }}
          >
            {moonLine}
          </div>
          <div
            style={{
              display: "flex",
              width: 120,
              height: 2,
              background: accent,
              marginTop: 34,
              opacity: 0.8,
            }}
          />
        </div>

        <div style={{ display: "flex", marginTop: 6, marginBottom: 6 }}>
          <Kundli asc={asc} planets={planets} ink={chartInk} accent={accent} signInk={signInk} />
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "flex-start",
            width: "100%",
          }}
        >
          {moonCard
            ? moonCard.lines.map((row, index) => {
                // Both edges are flush: every line but the last is stretched to the column,
                // and the breaks were written so that stretch stays under ten percent.
                const last = index === moonCard.lines.length - 1;
                return (
                  <div
                    key={`line-${index}`}
                    style={{
                      display: "flex",
                      width: "100%",
                      justifyContent: last ? "flex-start" : "space-between",
                      fontSize: 54,
                      lineHeight: 1.24,
                      color: night ? "#fdf8ec" : ink,
                    }}
                  >
                    {last
                      ? row
                      : row.split(" ").map((word, wordIndex) => (
                          <span key={`w-${index}-${wordIndex}`} style={{ display: "flex" }}>
                            {word}
                          </span>
                        ))}
                  </div>
                );
              })
            : null}
          <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, color: accent, marginTop: 34 }}>
            @ASTROVERSEMINI_BOT
          </div>
        </div>
      </div>
    ),
    { width: 1080, height: 1350, ...(fonts ? { fonts } : {}) }
  );
}
