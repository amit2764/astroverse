import type { SystemId } from "@/lib/systems/catalog";

/**
 * What is for sale, and what is not.
 *
 * One product, one price, no renewal. Telegram Stars is the only route that needs
 * nothing from the owner but the bot itself, and a one-time charge is the only shape
 * that can be tested end to end today: a subscription would need renewal, cancellation
 * and expiry handling that nothing here can verify yet.
 */
export const PRODUCT = {
  id: "pro",
  title: "AstroVerse Pro",
  description: "The other thirteen methods, the ruling that compares them, Match, and the year ahead.",
  stars: 199,
  currency: "XTR",
} as const;

/**
 * The three methods that run on the birth moment alone stay free, with today's reading
 * and the chart itself: the free tier has to be worth opening every day. Everything that
 * draws cards, casts rune stones, reads name letters or looks a year ahead is Pro.
 */
export const FREE_METHODS: readonly SystemId[] = ["western", "vedic", "tarot"];

export function isProMethod(id: string): boolean {
  return !FREE_METHODS.includes(id as SystemId);
}
