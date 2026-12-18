import { afterEach, describe, expect, it, vi } from "vitest";
import crypto from "node:crypto";
import type { NextRequest } from "next/server";

/**
 * The invoice route against a stubbed Bot API: a buyer who already paid is restored, and a
 * ledger that cannot be read fails closed. No invoice is created and no Stars are spent -
 * the stub records whether createInvoiceLink was ever called.
 */

const TOKEN = "123456:TEST-TOKEN-FOR-UNIT-TESTS-ONLY";
process.env.TELEGRAM_BOT_TOKEN = TOKEN;
process.env.SESSION_SECRET = "test-session-secret-0123456789abcdef";

const { POST } = await import("@/app/api/pay/invoice/route");
const { signPro } = await import("@/lib/pay/server");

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
  params.set("hash", crypto.createHmac("sha256", secret).update(check).digest("hex"));
  return params.toString();
}

function request(value: string, cookie?: { name: string; value: string }): NextRequest {
  return {
    cookies: {
      get: (name: string) => (cookie && name === cookie.name ? cookie : undefined),
    },
    json: async () => ({ initData: value, terms: true }),
    headers: new Headers({ "x-forwarded-for": `10.0.0.${Math.floor(Math.random() * 250) + 1}` }),
  } as unknown as NextRequest;
}

interface Call {
  method: string;
  body: Record<string, unknown>;
}

function stubTelegram(options: { transactions?: unknown[]; ledgerFails?: boolean }) {
  const calls: Call[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: { body?: string }) => {
    const method = String(url).split("/").pop() ?? "";
    const body = init?.body ? (JSON.parse(init.body) as Record<string, unknown>) : {};
    calls.push({ method, body });
    if (method === "getStarTransactions") {
      if (options.ledgerFails) {
        return new Response(JSON.stringify({ ok: false, description: "Internal Server Error" }), {
          status: 500,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(
        JSON.stringify({ ok: true, result: { transactions: options.transactions ?? [] } }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }
    if (method === "createInvoiceLink") {
      return new Response(JSON.stringify({ ok: true, result: "https://t.me/$invoice" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({ ok: true, result: true }), { status: 200 });
  });
  return calls;
}

/** A refund as the Bot API describes one: the same transaction id as the payment it
 *  reverses, as an outgoing transaction - which is what `receiver` marks. */
function refundOf(paid: { id: string }, userId: number, shape: "receiver" | "negative" | "both") {
  const base = {
    id: paid.id,
    amount: shape === "receiver" ? 199 : -199,
    date: Math.floor(Date.now() / 1000),
  };
  if (shape === "negative") return base;
  return { ...base, receiver: { type: "user", user: { id: userId } } };
}

function payment(userId: number, amount = 199) {
  return {
    id: "charge-1",
    amount,
    date: Math.floor(Date.now() / 1000),
    source: {
      type: "user",
      user: { id: userId },
      invoice_payload: `avpro2:${userId}:share:abcdef123456`,
    },
  };
}

describe("starting a payment", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("restores a buyer who already paid, and never makes an invoice", async () => {
    const userId = 9711580614;
    const calls = stubTelegram({ transactions: [payment(userId)] });
    const res = await POST(request(initData(userId)));
    const body = (await res.json()) as { paid: boolean; alreadyPaid: boolean; link: string | null };

    expect(body.paid).toBe(true);
    expect(body.alreadyPaid).toBe(true);
    expect(body.link).toBeNull();
    expect(calls.some((c) => c.method === "createInvoiceLink")).toBe(false);
    expect(res.headers.get("set-cookie")).toContain("av_pro=");
  });

  it("fails closed when the ledger cannot be read, and makes no invoice", async () => {
    const calls = stubTelegram({ ledgerFails: true });
    const res = await POST(request(initData(9711580614)));
    const body = (await res.json()) as { error: string };

    expect(res.status).toBe(503);
    expect(body.error).toContain("no payment was started");
    expect(calls.some((c) => c.method === "createInvoiceLink")).toBe(false);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("makes exactly one invoice when the account has not paid", async () => {
    const calls = stubTelegram({ transactions: [] });
    const res = await POST(request(initData(9711580614)));
    const body = (await res.json()) as { link: string };

    expect(res.status).toBe(200);
    expect(body.link).toBe("https://t.me/$invoice");
    expect(calls.filter((c) => c.method === "createInvoiceLink")).toHaveLength(1);
  });

  it("does not even read the ledger for an account that already holds it", async () => {
    const calls = stubTelegram({ transactions: [] });
    const cookie = {
      name: "av_pro",
      value: signPro({ telegramId: 9711580614, charge: "charge-1" }) ?? "",
    };
    const res = await POST(request(initData(9711580614), cookie));
    const body = (await res.json()) as { paid: boolean; link: string | null };

    expect(body.paid).toBe(true);
    expect(body.link).toBeNull();
    expect(calls).toHaveLength(0);
  });

  it("does not restore a refunded payment, in either shape the ledger can record", async () => {
    const userId = 9711580614;
    for (const shape of ["receiver", "negative", "both"] as const) {
      const paid = payment(userId);
      const calls = stubTelegram({ transactions: [paid, refundOf(paid, userId, shape)] });
      const res = await POST(request(initData(userId)));
      const body = (await res.json()) as { paid?: boolean; link: string };

      expect(body.paid, shape).toBeUndefined();
      expect(body.link, shape).toBe("https://t.me/$invoice");
      expect(calls.some((c) => c.method === "createInvoiceLink"), shape).toBe(true);
      expect(res.headers.get("set-cookie"), shape).toBeNull();
      vi.unstubAllGlobals();
    }
  });

  it("does not restore someone else's payment", async () => {
    const calls = stubTelegram({ transactions: [payment(42)] });
    const res = await POST(request(initData(9711580614)));
    const body = (await res.json()) as { paid?: boolean; link: string };

    expect(body.paid).toBeUndefined();
    expect(body.link).toBe("https://t.me/$invoice");
    expect(calls.some((c) => c.method === "createInvoiceLink")).toBe(true);
  });
});
