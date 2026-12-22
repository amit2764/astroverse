/**
 * Where a person came from, and the one link that goes out.
 *
 * Telegram hands the mini app a `startapp` parameter, which arrives inside the signed
 * initData, so the tag is set by Telegram and cannot be typed into a browser. It is kept
 * as a tag and the time it was seen - no birth data, no chart, nothing that identifies
 * what someone asked - so a share can be counted without holding anything about them.
 */

export const SOURCE_COOKIE = "av_src";

/** The mini app link. Every share carries a tag, so a share can be told from a profile
 *  link or a directory listing without asking anyone anything. */
export const SHARE_SOURCE = "share";

export const APP_LINK = `https://t.me/AstroVerseMini_bot?startapp=${SHARE_SOURCE}`;

/** Plain, because a share is read by a friend, not by a customer. */
export const SHARE_TEXT =
  "AstroVerse: a reading for the question you keep going round on. Today's reading is free.";

/**
 * What a share actually says, and how long it is.
 *
 * One sentence, then the short link on its own line: a reader sees two lines, not a wall of
 * percent-encoding. Telegram's share wrapper (`t.me/share/url?url=...&text=...`) is what
 * turns a share into a giant encoded string in the message, so nothing here builds one.
 */
export function shareMessage(): { text: string; url: string; characters: number } {
  return { text: SHARE_TEXT, url: APP_LINK, characters: SHARE_TEXT.length + 1 + APP_LINK.length };
}

/** Telegram's own share sheet. The url is the app, the text is what goes above it. */
export function shareUrl(link: string = APP_LINK, text: string = SHARE_TEXT): string {
  return `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
}

/** The one limit on a source tag, used by the writer and by every parser. Two numbers here
 *  is how a tag gets accepted at sign-in, carried into an invoice, paid for and then
 *  refused at confirm: the buyer pays and does not unlock. */
export const SOURCE_TAG_MAX = 32;

export const SOURCE_TAG_PATTERN = `[A-Za-z0-9_-]{1,${SOURCE_TAG_MAX}}`;

/** A tag is a short slug or nothing at all: anything else is dropped rather than stored. */
export function cleanSource(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return new RegExp(`^${SOURCE_TAG_PATTERN}$`).test(trimmed) ? trimmed : null;
}

/** What is written down: the tag, and when it was first seen. Nothing else. */
export function sourceRecord(tag: string, at: Date = new Date()): string {
  return `${tag}|${at.toISOString()}`;
}

/** The tag back out of that record, or null when the record is not one of ours. */
export function parseSourceRecord(value: string | null | undefined): string | null {
  if (!value) return null;
  const [tag] = value.split("|");
  return cleanSource(tag);
}
