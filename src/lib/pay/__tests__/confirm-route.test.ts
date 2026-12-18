import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import crypto from "node:crypto";
import type { NextRequest } from "next/server";

/**
 * A mocked purchase, end to end through the real confirm route.
 *
 * The Bot API is stubbed: no invoice is created, no Stars are spent, and nothing reaches
 * Telegram. What is real here is the route's own logic - initData validation, the ledger
 * scan, the signed cookie - so this proves the code paths and nothing about Telegram.
 */

const TOKEN = "123456:TEST-TOKEN-FOR-UNIT-TESTS-ONLY";
process.env.TELEGRAM_BOT_TOKEN = TOKEN;
process.env.SESSION_SECRET = "test-session-secret-0123456789abcdef";

function initData(userId: number): string {
  const params = new URLSearchParams({
    auth_date: String(Math.floor(Date.now() / 1000)),
    user: JSON.stringify({ id: userId, first_name: "Test" }),
  });
  const check = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");
  const secret = crypto.createHmac("sha256", "WebAppData").update(TOKEN).digest();
  const hash = crypto.createHmac("sha256", secret).update(check).digest("hex");
  params.set("hash", hash);
  return params.toString();
}

function request(value: string, cookie?: string): NextRequest {
  return {
    cookies: {
      get: (name: string) => (cookie && name === "av_pro" ? { name, value: cookie } : undefined),
    },
    json: async () => ({ initData: value }),
    headers: new Headers(),
  } as unknown as NextRequest;
}

function stubLedger(transactions: unknown[]) {
  vi.stubGlobal("fetch", async () => {
    return new Response(JSON.stringify({ ok: true, result: { transactions } }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
}

function paidTransaction(userId: number, payload: string, amount = 199) {
  return {
    id: "charge-1",
    amount,
    date: Math.floor(Date.now() / 1000),
    source: { type: "user", user: { id: userId }, invoice_payload: payload },
  };
}

const { POST } = await import("@/app/api/pay/confirm/route");
const { verifyPro } = await import("@/lib/pay/server");

describe("the confirm route, against a stubbed ledger", () => {
  beforeEach(() => {
    vi.resetModules();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("unlocks when the ledger holds this payer's payment for this payload", async () => {
    const userId = 9711580614;
    stubLedger([paidTransaction(userId, `avpro2:${userId}:share:abcdef123456`)]);
    const res = await POST(request(initData(userId)));
    const body = (await res.json()) as { paid: boolean; source?: string };
    expect(body.paid).toBe(true);
    expect(body.source).toBe("share");

    const setCookie = res.headers.get("set-cookie") ?? "";
    const value = decodeURIComponent(/av_pro=([^;]+)/.exec(setCookie)?.[1] ?? "");
    expect(value).not.toBe("");
    expect(verifyPro(value)).toMatchObject({ telegramId: userId, source: "share" });
  });

  it("restores on a fresh session, because the ledger is the record and not the cookie", async () => {
    const userId = 9711580614;
    stubLedger([paidTransaction(userId, `avpro2:${userId}:share:abcdef123456`)]);
    const first = await POST(request(initData(userId)));
    expect(((await first.json()) as { paid: boolean }).paid).toBe(true);

    // A second device, or the same one after its cookies were cleared: no av_pro at all.
    const second = await POST(request(initData(userId)));
    const body = (await second.json()) as { paid: boolean };
    expect(body.paid).toBe(true);
    expect(second.headers.get("set-cookie")).toContain("av_pro=");
  });

  it("does not unlock on someone else's payment", async () => {
    const userId = 9711580614;
    stubLedger([paidTransaction(42, "avpro2:42:share:abcdef123456")]);
    const res = await POST(request(initData(userId)));
    expect(((await res.json()) as { paid: boolean }).paid).toBe(false);
  });

  it("does not unlock when the ledger is empty", async () => {
    stubLedger([]);
    const res = await POST(request(initData(9711580614)));
    expect(((await res.json()) as { paid: boolean }).paid).toBe(false);
  });

  it("does not unlock from a payment that was refunded", async () => {
    // A refund is a second transaction with the same id as the payment it reverses, as an
    // outgoing transaction: `receiver` exists only on outgoing ones. The original still sits
    // in the ledger, so matching on it alone would hand back what was returned.
    const userId = 9711580614;
    const paid = paidTransaction(userId, `avpro2:${userId}:share:abcdef123456`);
    const refunded = {
      id: paid.id,
      amount: 199,
      date: Math.floor(Date.now() / 1000),
      receiver: { type: "user", user: { id: userId } },
    };
    stubLedger([paid, refunded]);
    const res = await POST(request(initData(userId)));
    const body = (await res.json()) as { paid: boolean; error?: string };
    expect(body.paid).toBe(false);
    expect(body.error).toContain("refunded");
  });
});
