/**
 * Which day it is for the reader.
 *
 * The app is read in India, so its day has to agree with the reader's, not with the
 * server's clock. Every date used to come from `toISOString()`, which is UTC: at 02:00 IST
 * that is still the previous day, so the card, the weekday and the panchang were a day
 * behind for anyone who opened the app between midnight and 05:30. One function decides the
 * day here, so the Today card, the panchang file it loads, the cache keys, the readings and
 * the cron that sends the morning card cannot disagree with each other.
 */
export const APP_TIME_ZONE = "Asia/Kolkata";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The reader's calendar day, as YYYY-MM-DD. en-CA formats exactly that way. */
export function appDayIso(at: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: APP_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

/** 0 = Sunday, in the reader's zone. */
export function appWeekdayIndex(at: Date = new Date()): number {
  const short = new Intl.DateTimeFormat("en-US", { timeZone: APP_TIME_ZONE, weekday: "short" }).format(at);
  const index = WEEKDAYS.indexOf(short);
  return index === -1 ? at.getUTCDay() : index;
}
