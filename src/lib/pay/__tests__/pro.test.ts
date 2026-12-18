import { describe, expect, it } from "vitest";
import { FREE_METHODS, PRODUCT, isProMethod } from "../config";
import { invoicePayer, invoiceSource, newInvoicePayload, signPro, verifyPro, webhookSecret } from "../server";
import { SOURCE_TAG_MAX, cleanSource, parseSourceRecord } from "@/lib/attribution";
import { SYSTEMS } from "@/lib/systems/catalog";

describe("what is for sale", () => {
  it("is priced in Telegram Stars, one payment", () => {
    expect(PRODUCT.currency).toBe("XTR");
    expect(Number.isInteger(PRODUCT.stars)).toBe(true);
    expect(PRODUCT.stars).toBeGreaterThan(0);
  });

  it("splits the sixteen methods into three free and thirteen paid", () => {
    const free = SYSTEMS.filter((s) => !isProMethod(s.id));
    const paid = SYSTEMS.filter((s) => isProMethod(s.id));
    expect(free.map((s) => s.id).sort()).toEqual([...FREE_METHODS].sort());
    expect(free).toHaveLength(3);
    expect(paid).toHaveLength(13);
  });

  it("keeps the three chart methods free and every drawing method paid", () => {
    expect(isProMethod("western")).toBe(false);
    expect(isProMethod("vedic")).toBe(false);
    expect(isProMethod("tarot")).toBe(false);
    expect(isProMethod("celtic")).toBe(true);
    expect(isProMethod("iching")).toBe(true);
    expect(isProMethod("transits")).toBe(true);
  });
});

describe("the invoice payload", () => {
  it("names the payer and nothing else", () => {
    const payload = newInvoicePayload(9711580614);
    expect(invoicePayer(payload)).toBe(9711580614);
    expect(invoiceSource(payload)).toBeNull();
    expect(payload.length).toBeLessThanOrEqual(128);
  });

  it("carries the source tag, so the star ledger holds where a sale came from", () => {
    const payload = newInvoicePayload(9711580614, "share");
    expect(invoicePayer(payload)).toBe(9711580614);
    expect(invoiceSource(payload)).toBe("share");
    expect(payload.length).toBeLessThanOrEqual(128);
  });

  it("carries every tag the sign-in would accept, so a paid tag can always be read back", () => {
    // The bug this guards: a tag accepted on the way in, carried into an invoice, paid for,
    // and then refused by the parser at confirm - the buyer pays and does not unlock.
    for (let length = 1; length <= SOURCE_TAG_MAX; length += 1) {
      const tag = "a".repeat(length);
      expect(cleanSource(tag)).toBe(tag);
      const payload = newInvoicePayload(9711580614, tag);
      expect(invoicePayer(payload)).toBe(9711580614);
      expect(invoiceSource(payload)).toBe(tag);
      expect(payload.length).toBeLessThanOrEqual(128);
      // The confirm route's own test for a matching transaction.
      const matched =
        PRODUCT.stars === 199 &&
        payload !== null &&
        invoicePayer(payload) === 9711580614;
      expect(matched).toBe(true);
    }
  });

  it("refuses a tag one character over the limit before an invoice exists", () => {
    const tooLong = "a".repeat(SOURCE_TAG_MAX + 1);
    expect(cleanSource(tooLong)).toBeNull();
    expect(parseSourceRecord(`${tooLong}|2026-12-18T11:05:00.000Z`)).toBeNull();
    const payload = newInvoicePayload(9711580614, tooLong);
    expect(invoiceSource(payload)).toBeNull();
    expect(invoicePayer(payload)).toBe(9711580614);
  });

  it("drops a tag that is not a plain slug rather than carrying it", () => {
    const payload = newInvoicePayload(9711580614, "two words and /slashes");
    expect(invoiceSource(payload)).toBeNull();
    expect(invoicePayer(payload)).toBe(9711580614);
  });

  it("still recognises an invoice made before the tag existed", () => {
    expect(invoicePayer("avpro1:9711580614:abcdef123456")).toBe(9711580614);
    expect(invoiceSource("avpro1:9711580614:abcdef123456")).toBeNull();
  });

  it("does not accept a payload it did not mint", () => {
    expect(invoicePayer("")).toBeNull();
    expect(invoicePayer(undefined)).toBeNull();
    expect(invoicePayer("avpro1:9711580614:NOTHEX")).toBeNull();
    expect(invoicePayer("avpro1::abcdef123456")).toBeNull();
    expect(invoicePayer("something-else:1:abcdef123456")).toBeNull();
    expect(invoicePayer("avpro2:9711580614:share:NOTHEX")).toBeNull();
  });
});

describe("the entitlement", () => {
  it("round-trips a payment into a grant", () => {
    const token = signPro({ telegramId: 9711580614, charge: "charge-1" });
    expect(token).toBeTruthy();
    expect(verifyPro(token)).toEqual({ telegramId: 9711580614, charge: "charge-1" });
  });

  it("refuses a token that was edited, emptied or signed elsewhere", () => {
    const token = signPro({ telegramId: 9711580614, charge: "charge-1" })!;
    const sig = token.split(".")[1];
    const other = Buffer.from(JSON.stringify({ telegramId: 1, charge: "x", exp: 9999999999 })).toString("base64url");
    expect(verifyPro(`${other}.${sig}`)).toBeNull();
    expect(verifyPro(`x.${"a".repeat(sig.length)}`)).toBeNull();
    expect(verifyPro("")).toBeNull();
    expect(verifyPro(null)).toBeNull();
  });

  it("expires", () => {
    const token = signPro({ telegramId: 1, charge: "c" }, -10);
    expect(token).toBeTruthy();
    expect(verifyPro(token)).toBeNull();
  });
});

describe("the webhook secret", () => {
  it("is derived from the bot token, so a different bot cannot sign for this one", () => {
    const a = webhookSecret("123:AAA");
    const b = webhookSecret("123:BBB");
    expect(a).toHaveLength(48);
    expect(a).not.toBe(b);
    expect(webhookSecret("123:AAA")).toBe(a);
  });
});
