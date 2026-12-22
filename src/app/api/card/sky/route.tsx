import { cookies } from "next/headers";
import { panchangFor } from "@/lib/astrology/panchang";
import { skyCard } from "@/lib/sky-card";

/** The sky is read for the app's own place and offset, the same ones the morning message
 *  and /day/[date] use, so the picture and the app cannot disagree. */
const PLACE = { latitude: 25.44478, longitude: 81.84322, offsetMinutes: 330 };

/**
 * Today's sky as a picture. No parameter carries anything: the card is the same for every
 * reader, and the personal card is drawn on the device where the chart already is.
 */
export async function GET() {
  // Read per request: the card carries the day, so it must not be baked at build time.
  await cookies();
  const now = new Date();
  const panchang = panchangFor(now, PLACE.latitude, PLACE.longitude, PLACE.offsetMinutes);
  return skyCard(panchang, now);
}
