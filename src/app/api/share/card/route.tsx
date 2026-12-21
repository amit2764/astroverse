import { ImageResponse } from "next/og";
import { cookies } from "next/headers";
import { panchangFor } from "@/lib/astrology/panchang";

/** The sky is read for the app's own place and offset, the same ones the app uses. */
const PLACE = { latitude: 25.44478, longitude: 81.84322, offsetMinutes: 330 };



/**
 * Today's reading as a picture.
 *
 * One card, 1200x630, the size every chat client previews well: the day, the moon and the
 * app's own mark. It is the same sky the app opens on, so a shared card cannot say
 * something the app does not.
 */
export async function GET() {
  // Read per request: the card carries the day, so it must not be baked at build time.
  await cookies();
  const now = new Date();
  const day = panchangFor(now, PLACE.latitude, PLACE.longitude, PLACE.offsetMinutes);
  const date = now.toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Asia/Kolkata",
  });

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(160deg, #1f1712 0%, #2c2119 60%, #3a2a1d 100%)",
          color: "#f3e7d6",
          padding: "72px 80px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 34, letterSpacing: 2, color: "#d9b98a" }}>ASTROVERSE</div>
          <div style={{ display: "flex", fontSize: 28, color: "#b9a389" }}>{date}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 76, lineHeight: 1.1 }}>Moon in {day.nakshatra.name}</div>
          <div style={{ display: "flex", fontSize: 40, color: "#e6cfae", marginTop: 18 }}>
            {day.tithi.paksha} {day.tithi.name} · pada {day.nakshatra.pada}
          </div>
          {day.rahuKaal ? (
            <div style={{ display: "flex", fontSize: 32, color: "#b9a389", marginTop: 14 }}>
              Rahu kaal {day.rahuKaal.start} to {day.rahuKaal.end}
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
          <div style={{ display: "flex", fontSize: 30, color: "#d9b98a" }}>Today&apos;s sky, free to read</div>
          <div style={{ display: "flex", fontSize: 26, color: "#8f7c68" }}>astroverse-lac.vercel.app</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
