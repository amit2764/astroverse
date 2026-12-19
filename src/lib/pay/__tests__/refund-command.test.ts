import { afterEach, describe, expect, it, vi } from "vitest";
import crypto from "node:crypto";
import type { NextRequest } from "next/server";

/**
 * /refund is the owner's command and nobody else's. A stranger who sends it gets silence and
 * no call is made; the owner gets the refund and a plain answer.
 */

const TOKEN = "123456:TEST-TOKEN-FOR-UNIT-TESTS-ONLY";
const OWNER = 9711580614;
const STRANGER = 555000111;
const CHARGE = "charge-abc-123";

process.env.TELEGRAM_BOT_TOKEN = TOKEN;
process.env.SESSION_SECRET = "test-session-secret-0123456789abcdef";
process.env.ADMIN_TELEGRAM_IDS = String(OWNER);

const { POST } = await import("@/app/api/telegram/webhook/route");

function secret() {
  return crypto.createHash("sha256").update(`astroverse-webhook:${TOKEN}`).digest("hex").slice(0, 48);
}

function update(fromId: number, text: string) {
  return {
    update_id: 1,
    message: {
      message_id: 10,
      date: 1_700_000_000,
      chat: { id: fromId },
      from: { id: fromId },
      text,
    },
  };
}

function request(body: unknown): NextRequest {
  return {
    headers: new Headers({ "x-telegram-bot-api-secret-token": secret() }),
    json: async () => body,
  } as unknown as NextRequest;
}

function stubApi(transactions: unknown[]) {
  const calls: { method: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: { body?: string }) => {
    const method = String(url).split("/").pop() ?? "";
    calls.push({ method, body: init?.body ? JSON.parse(init.body) : {} });
    if (method === "getStarTransactions") {
      return new Response(JSON.stringify({ ok: true, result: { transactions } }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true, result: true }), { status: 200 });
  });
  return calls;
}

const paid = {
  id: CHARGE,
  amount: 199,
  date: 1_700_000_000,
  source: { type: "user", user: { id: OWNER }, invoice_payload: `avpro2:${OWNER}:share:abcdef123456` },
};

describe("/refund", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("refunds for the owner, and answers him", async () => {
    const calls = stubApi([paid]);
    const res = await POST(request(update(OWNER, `/refund ${CHARGE}`)));

    expect(res.status).toBe(200);
    expect(calls.some((c) => c.method === "refundStarPayment")).toBe(true);
    const reply = calls.find((c) => c.method === "sendMessage");
    expect(String(reply?.body.text)).toContain("Refunded 199 Stars");
  });

  it("does nothing at all for anyone else", async () => {
    const calls = stubApi([paid]);
    const res = await POST(request(update(STRANGER, `/refund ${CHARGE}`)));

    expect(res.status).toBe(200);
    expect(calls.some((c) => c.method === "refundStarPayment")).toBe(false);
    expect(calls.some((c) => c.method === "sendMessage")).toBe(false);
  });

  it("does nothing when no owner is configured", async () => {
    const before = process.env.ADMIN_TELEGRAM_IDS;
    delete process.env.ADMIN_TELEGRAM_IDS;
    const calls = stubApi([paid]);
    await POST(request(update(OWNER, `/refund ${CHARGE}`)));

    expect(calls.some((c) => c.method === "refundStarPayment")).toBe(false);
    process.env.ADMIN_TELEGRAM_IDS = before;
  });

  it("tells the owner the usage when the id is missing", async () => {
    const calls = stubApi([paid]);
    await POST(request(update(OWNER, "/refund")));

    const reply = calls.find((c) => c.method === "sendMessage");
    expect(String(reply?.body.text)).toContain("/refund <id");
    expect(calls.some((c) => c.method === "refundStarPayment")).toBe(false);
  });

  it("still answers the other commands for anyone", async () => {
    const calls = stubApi([]);
    await POST(request(update(STRANGER, "/paysupport")));

    const reply = calls.find((c) => c.method === "sendMessage");
    expect(String(reply?.body.text)).toContain("Telegram support cannot help");
  });
});
