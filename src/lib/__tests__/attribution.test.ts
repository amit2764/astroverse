import { describe, expect, it } from "vitest";
import {
  APP_LINK,
  SHARE_SOURCE,
  SHARE_TEXT,
  SOURCE_TAG_MAX,
  cleanSource,
  parseSourceRecord,
  shareUrl,
  sourceRecord,
} from "../attribution";

describe("the link that goes out", () => {
  it("is the mini app, tagged as a share", () => {
    expect(APP_LINK).toBe(`https://t.me/AstroVerseMini_bot?startapp=${SHARE_SOURCE}`);
  });

  it("goes through Telegram's share sheet with the app first and a plain line above it", () => {
    const url = shareUrl();
    expect(url.startsWith("https://t.me/share/url?url=")).toBe(true);
    expect(url).toContain(encodeURIComponent(APP_LINK));
    expect(url).toContain(encodeURIComponent(SHARE_TEXT));
    expect(SHARE_TEXT.toLowerCase()).not.toContain("buy now");
  });
});

describe("the source tag", () => {
  it("keeps a plain slug", () => {
    expect(cleanSource("share")).toBe("share");
    expect(cleanSource("telegram_channel-1")).toBe("telegram_channel-1");
    expect(cleanSource("  share  ")).toBe("share");
    // The limit is one number, shared with the invoice payload: a tag accepted here has to
    // be readable back off the ledger when the payment arrives.
    expect(cleanSource("a".repeat(SOURCE_TAG_MAX))).toBe("a".repeat(SOURCE_TAG_MAX));
  });

  it("drops anything that is not one", () => {
    expect(cleanSource("")).toBeNull();
    expect(cleanSource(null)).toBeNull();
    expect(cleanSource(undefined)).toBeNull();
    expect(cleanSource("two words")).toBeNull();
    expect(cleanSource("../etc/passwd")).toBeNull();
    expect(cleanSource("a".repeat(SOURCE_TAG_MAX + 1))).toBeNull();
    expect(cleanSource("naïve")).toBeNull();
  });

  it("is recorded as the tag and the time, and nothing else", () => {
    const at = new Date("2026-12-18T11:05:00.000Z");
    expect(sourceRecord("share", at)).toBe("share|2026-12-18T11:05:00.000Z");
  });

  it("reads back only the tag from that record, and refuses anything else", () => {
    expect(parseSourceRecord("share|2026-12-18T11:05:00.000Z")).toBe("share");
    expect(parseSourceRecord("share")).toBe("share");
    expect(parseSourceRecord("two words|2026-12-18T11:05:00.000Z")).toBeNull();
    expect(parseSourceRecord("")).toBeNull();
    expect(parseSourceRecord(undefined)).toBeNull();
  });
});
