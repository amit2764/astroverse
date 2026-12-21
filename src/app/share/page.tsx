import type { Metadata } from "next";
import { cookies } from "next/headers";
import { panchangFor } from "@/lib/astrology/panchang";

const PLACE = { latitude: 25.44478, longitude: 81.84322, offsetMinutes: 330 };
const APP_URL = "https://astroverse-lac.vercel.app";

/**
 * The page a shared card points at.
 *
 * The card itself is an image, and a chat client shows it as the preview for this link.
 * Anyone who taps through lands here and is one button from the app, with the day's sky
 * already named so the page is not a bare redirect.
 */
export const instant = false;

export async function generateMetadata(): Promise<Metadata> {
  await cookies();
  const now = new Date();
  const day = panchangFor(now, PLACE.latitude, PLACE.longitude, PLACE.offsetMinutes);
  const title = `Moon in ${day.nakshatra.name} · AstroVerse`;
  const description = `Today's sky: ${day.tithi.paksha} ${day.tithi.name}. Free to read, no sign-up.`;
  const image = `${APP_URL}/api/share/card`;
  return {
    title,
    description,
    openGraph: { title, description, images: [image], url: `${APP_URL}/share`, type: "website" },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function SharePage() {
  // Per request: the page names the day, so it cannot be baked into the build.
  await cookies();
  const now = new Date();
  const day = panchangFor(now, PLACE.latitude, PLACE.longitude, PLACE.offsetMinutes);
  return (
    <div className="app-shell">
      <div className="screen px-6 pb-16 pt-6">
        <h1 className="serif t-headline leading-[1.15]">Moon in {day.nakshatra.name}</h1>
        <p className="mt-3 t-body leading-[1.62] text-[var(--text-soft)]">
          {day.tithi.paksha} {day.tithi.name}, pada {day.nakshatra.pada}. Today&apos;s sky, read
          from the ephemeris, free and with no sign-up.
        </p>
        <a className="welcome-cta mt-6 inline-block" href={APP_URL}>
          Open AstroVerse
        </a>
        <p className="mt-6 t-body text-[var(--text-soft)]">
          AstroVerse is a Telegram mini app: today&apos;s panchang, muhurta, your kundli and
          compatibility. Pro is 199 Stars once, no subscription.
        </p>
      </div>
    </div>
  );
}
