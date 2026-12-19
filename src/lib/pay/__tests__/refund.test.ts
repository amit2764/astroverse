import { afterEach, describe, expect, it, vi } from "vitest";

/**
 * The refund, against the Bot API's documented contract: refundStarPayment takes the payer
 * and the payment's id, and the payment id is the one the ledger carries. Nothing here
 * spends anything - the Bot API is stubbed and the stub records what was called.
 */

const TOKEN = "123456:TEST-TOKEN-FOR-UNIT-TESTS-ONLY";
process.env.TELEGRAM_BOT_TOKEN = TOKEN;
process.env.SESSION_SECRET = "test-session-secret-0123456789abcdef";

const { refundCharge } = await import("@/lib/pay/refund");

const PAYER = 9711580614;
const CHARGE = "charge-abc-123";

function payment(overrides: Record<string, unknown> = {}) {
  return {
    id: CHARGE,
    amount: 199,
    date: 1_700_000_000,
    source: { type: "user", user: { id: PAYER }, invoice_payload: `avpro2:${PAYER}:share:abcdef123456` },
    ...overrides,
  };
}

function stub(transactions: unknown[], refund: { ok: boolean; description?: string } = { ok: true }) {
  const calls: { method: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: { body?: string }) => {
    const method = String(url).split("/").pop() ?? "";
    calls.push({ method, body: init?.body ? JSON.parse(init.body) : {} });
    if (method === "getStarTransactions") {
      return new Response(JSON.stringify({ ok: true, result: { transactions } }), { status: 200 });
    }
    if (method === "refundStarPayment") {
      if (!refund.ok) {
        return new Response(JSON.stringify({ ok: false, description: refund.description }), {
          status: 400,
        });
      }
      return new Response(JSON.stringify({ ok: true, result: true }), { status: 200 });
    }
    return new Response(JSON.stringify({ ok: true, result: true }), { status: 200 });
  });
  return calls;
}

describe("refunding a payment", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("calls refundStarPayment with the payer and the payment id", async () => {
    const calls = stub([payment()]);
    const result = await refundCharge(TOKEN, CHARGE);

    expect(result.ok).toBe(true);
    const refund = calls.find((c) => c.method === "refundStarPayment");
    expect(refund?.body).toEqual({ user_id: PAYER, telegram_payment_charge_id: CHARGE });
    expect(result.message).toContain("Refunded 199 Stars");
  });

  it("does not refund twice", async () => {
    const refunded = { id: CHARGE, amount: 199, date: 1_700_000_100, receiver: { type: "user", user: { id: PAYER } } };
    const calls = stub([payment(), refunded]);
    const result = await refundCharge(TOKEN, CHARGE);

    expect(result.ok).toBe(false);
    expect(result.message).toContain("already refunded");
    expect(calls.some((c) => c.method === "refundStarPayment")).toBe(false);
  });

  it("does not refund a payment it cannot find", async () => {
    const calls = stub([payment()]);
    const result = await refundCharge(TOKEN, "charge-does-not-exist");

    expect(result.ok).toBe(false);
    expect(result.message).toContain("No payment with that id");
    expect(calls.some((c) => c.method === "refundStarPayment")).toBe(false);
  });

  it("reports Telegram's refusal instead of claiming success", async () => {
    stub([payment()], { ok: false, description: "Bad Request: CHARGE_ALREADY_REFUNDED" });
    const result = await refundCharge(TOKEN, CHARGE);

    expect(result.ok).toBe(false);
    expect(result.message).toContain("CHARGE_ALREADY_REFUNDED");
  });

  it("says plainly that a refund does not reach an unlock already on a device", async () => {
    stub([payment()]);
    const result = await refundCharge(TOKEN, CHARGE);
    expect(result.message).toContain("reopening the app will not restore it");
  });
});
