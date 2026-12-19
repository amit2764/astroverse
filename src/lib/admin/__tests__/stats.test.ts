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
