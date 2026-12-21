import { ImageResponse } from "next/og";
import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { panchangFor } from "@/lib/astrology/panchang";

/** The sky is read for the app's own place and offset, the same ones the app uses. */
const PLACE = { latitude: 25.44478, longitude: 81.84322, offsetMinutes: 330 };

/** A serif for the card, fetched once per process. If it cannot be fetched the card still
 *  draws, in the default face. */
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

/** The parameters a personal card used to travel in. A card is drawn on the device now, so
 *  a request carrying any of these is refused rather than quietly ignored: the address bar,
 *  the history, a forwarded link and an access log are all places a birth chart should not
 *  be sitting. */
const PERSONAL = ["n", "m", "asc", "p", "l"];

/**
 * The card a shared link shows as its preview.
 *
 * This draws the day's sky and nothing else. It takes no name, no birth detail and no
 * placements, so the URL carries no personal data and the image it returns is the same for
 * everyone who opens it. The card a reader sends to a friend is drawn in their own browser
 * from their own chart, in src/lib/card-image.ts.
 */
export async function GET(req: NextRequest) {
  // Read per request: the card carries the day, so it must not be baked at build time.
  await cookies();
  const q = req.nextUrl.searchParams;
  const personal = PERSONAL.filter((key) => q.has(key));
  if (personal.length > 0) {
    return new Response(
      JSON.stringify({
        error:
          "This card carries the day's sky only. A card made from a birth chart is drawn on the device and is never fetched by URL.",
      }),
      { status: 400, headers: { "content-type": "application/json" } }
    );
  }

  const now = new Date();
  const day = panchangFor(now, PLACE.latitude, PLACE.longitude, PLACE.offsetMinutes);

  const font = await serif();
  const serifFamily = font ? "CardSerif" : "serif";
  const fonts = font ? [{ name: "CardSerif", data: font, style: "normal" as const }] : undefined;

  const gold = "#d8b56a";
  const cream = "#fffaf0";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(180deg, #1b1c3a 0%, #141530 45%, #0b0b18 100%)",
          padding: "90px 70px",
          fontFamily: serifFamily,
          position: "relative",
        }}
      >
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
                display: "flex",
              }}
            />
          ))}
        </div>

        <div style={{ display: "flex", fontSize: 24, letterSpacing: 8, color: gold }}>ASTROVERSE</div>
        <div
          style={{
            display: "flex",
            fontSize: 104,
            lineHeight: 1.02,
            marginTop: 26,
            textAlign: "center",
            maxWidth: 940,
            color: cream,
          }}
        >
          {`Moon in ${day.nakshatra.name}`}
        </div>
        <div style={{ display: "flex", width: 120, height: 2, background: gold, marginTop: 34, opacity: 0.8 }} />
        <div
          style={{
            display: "flex",
            fontSize: 42,
            lineHeight: 1.4,
            marginTop: 40,
            textAlign: "center",
            maxWidth: 860,
            color: "#fdf8ec",
          }}
        >
          {`Today's sky: ${day.tithi.paksha} ${day.tithi.name}, pada ${day.nakshatra.pada}. Free to read, no sign-up.`}
        </div>
        <div style={{ display: "flex", fontSize: 22, letterSpacing: 4, color: gold, marginTop: 48 }}>
          @ASTROVERSEMINI_BOT
        </div>
      </div>
    ),
    { width: 1080, height: 1350, ...(fonts ? { fonts } : {}) }
  );
}
