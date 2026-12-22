import { ImageResponse } from "next/og";
import { LOGO_CRESCENT, LOGO_INK, LOGO_STAR } from "@/lib/logo";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Panchang } from "@/lib/astrology/panchang";

/**
 * The sky as a picture, for the morning message.
 *
 * Nothing personal is on it and nothing personal is needed to draw it: it is the same card
 * for everyone who follows the bot, so it carries no name, no birth detail and no placement.
 * The personal day card is drawn on the device, where the chart already lives.
 *
 * Paper and type follow the cards the app draws in the browser, so the picture that arrives
 * in a chat looks like the app it opens.
 */

const GOLD = "#8a6a2f";
const INK = "#241f1a";
const MUTED = "#6b5f4f";

/** The app's own face, served from public/fonts. If it cannot be read the card still draws
 *  in the bundled sans rather than failing the send. */
async function face(): Promise<{ name: string; data: Buffer }[]> {
  try {
    const data = await readFile(path.join(process.cwd(), "public", "fonts", "neuton-regular.ttf"));
    return [{ name: "CardSerif", data }];
  } catch {
    return [];
  }
}

export async function skyCard(panchang: Panchang, at: Date): Promise<ImageResponse> {
  const fonts = await face();
  const family = fonts.length ? "CardSerif" : "sans-serif";
  const date = at
    .toLocaleDateString("en-IN", {
      weekday: "long",
      day: "numeric",
      month: "long",
      timeZone: "Asia/Kolkata",
    })
    .toUpperCase();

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
          background: "linear-gradient(180deg, #f6eeda 0%, #f2e8d5 60%, #ebdfc6 100%)",
          fontFamily: family,
          color: INK,
          padding: "0 70px",
        }}
      >
        <svg width="52" height="52" viewBox="0 0 100 100" style={{ marginBottom: 26 }}>
          <g stroke={LOGO_INK} strokeWidth="3" strokeLinecap="round">
            <line x1="85.6" y1="50" x2="94" y2="50" />
            <line x1="50" y1="85.6" x2="50" y2="94" />
            <line x1="14.4" y1="50" x2="6" y2="50" />
            <line x1="50" y1="14.4" x2="50" y2="6" />
          </g>
          <circle cx="50" cy="50" r="44" stroke={LOGO_INK} strokeWidth="3.4" fill="none" />
          <path d={LOGO_CRESCENT} fill={LOGO_INK} />
          <polygon points={LOGO_STAR} fill={LOGO_INK} />
        </svg>

        <div style={{ display: "flex", fontSize: 26, letterSpacing: 6, color: GOLD }}>{date}</div>

        <div
          style={{
            display: "flex",
            fontSize: 104,
            lineHeight: 1.05,
            marginTop: 96,
            textAlign: "center",
          }}
        >
          Moon in {panchang.nakshatra.name}
        </div>

        <div style={{ display: "flex", width: 120, height: 2, background: GOLD, marginTop: 54 }} />

        <div style={{ display: "flex", fontSize: 46, marginTop: 54, textAlign: "center" }}>
          {panchang.tithi.paksha} {panchang.tithi.name}
        </div>
        <div style={{ display: "flex", fontSize: 34, color: MUTED, marginTop: 18 }}>
          pada {panchang.nakshatra.pada}
        </div>

        {panchang.rahuKaal ? (
          <div style={{ display: "flex", fontSize: 36, color: MUTED, marginTop: 40 }}>
            Rahu kaal {panchang.rahuKaal.start} to {panchang.rahuKaal.end}
          </div>
        ) : null}

        <div style={{ display: "flex", fontSize: 24, letterSpacing: 4, color: MUTED, marginTop: 150 }}>
          @ASTROVERSEMINI_BOT
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      fonts: fonts.length ? [{ name: "CardSerif", data: fonts[0].data, style: "normal", weight: 400 }] : undefined,
    }
  );
}
