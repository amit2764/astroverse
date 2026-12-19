import { describe, expect, it, vi } from "vitest";
import type { StarTransaction } from "@/lib/pay/bot-api";

/**
 * The owner's numbers have to be the right numbers: one product's price counts as a
 * purchase, a refund is not a purchase, and two payments from one account are one payer.
 */

const rows = [{ count: 4, last_seen: "2026-12-19T09:00:00.000Z" }];

vi.mock("@/lib/db/neon", () => ({
  getSql: () => async () => rows,
}));

vi.mock("@/lib/pay/server", () => ({
  botToken: () => "test-token",
  APP_URL: "https://app.test",
}));

const getWebhookInfo = vi.fn();
vi.mock("@/lib/pay/bot-api", () => ({
  bot: (...args: unknown[]) => getWebhookInfo(...args),
}));

const scanLedger = vi.fn();
vi.mock("@/lib/pay/ledger", () => ({
  scanLedger: (...args: unknown[]) => scanLedger(...args),
}));

const { adminStats } = await import("@/lib/admin/stats");

function payment(id: string, payer: number, amount = 199): StarTransaction {
  return { id, amount, date: 0, source: { type: "user", user: { id: payer } } };
}

function refundOf(id: string): StarTransaction {
  return { id, amount: -199, date: 0, receiver: { type: "user", user: { id: 1 } } };
}

describe("adminStats", () => {
  it("counts purchases at this product's price, distinct payers and refunds apart", async () => {
    scanLedger.mockResolvedValue({
      transactions: [
        payment("a", 11),
        payment("b", 11),
        payment("c", 22),
        payment("d", 33, 100), // a different product's price is not ours
        refundOf("a"),
      ],
      error: null,
    });

    getWebhookInfo.mockResolvedValue({
      ok: true,
      result: {
        url: "https://app.test/api/telegram/webhook",
        pending_update_count: 0,
      },
    });

    const stats = await adminStats();

    expect(stats.accounts).toEqual({
      counted: true,
      total: 4,
      lastSignIn: "2026-12-19T09:00:00.000Z",
      error: null,
    });
    expect(stats.stars.read).toBe(true);
    expect(stats.stars.purchases).toBe(3);
    expect(stats.stars.totalStars).toBe(597);
    expect(stats.stars.payers).toBe(3);
    expect(stats.stars.refunds).toBe(1);
    expect(stats.grants.tracked).toBe(false);
    expect(stats.webhook).toEqual({
      checked: true,
      set: true,
      url: "https://app.test/api/telegram/webhook",
      matches: true,
      pending: 0,
      lastErrorDate: null,
      lastErrorMessage: null,
      error: null,
    });
  });

  it("flags a webhook that points somewhere else, which is what loses a payment", async () => {
    scanLedger.mockResolvedValue({ transactions: [], error: null });
    getWebhookInfo.mockResolvedValue({
      ok: true,
      result: { url: "https://elsewhere.example/hook", pending_update_count: 3, last_error_date: 1766000000, last_error_message: "Wrong response from the webhook: 404 Not Found" },
    });

    const stats = await adminStats();

    expect(stats.webhook.matches).toBe(false);
    expect(stats.webhook.pending).toBe(3);
    expect(stats.webhook.lastErrorMessage).toContain("404");
    expect(stats.webhook.lastErrorDate).toBe(new Date(1766000000 * 1000).toISOString());
  });

  it("says so instead of guessing when the ledger cannot be read", async () => {
    scanLedger.mockResolvedValue({ transactions: [], error: "Unauthorized" });

    const stats = await adminStats();

    expect(stats.stars.read).toBe(false);
    expect(stats.stars.purchases).toBeNull();
    expect(stats.stars.error).toBe("Unauthorized");
    expect(stats.accounts.total).toBe(4);
  });
});
