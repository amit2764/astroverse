/**
 * When a reading may be shown.
 *
 * A draw is dealt face down and the answer is not in the page until the draw has been
 * read. Holding until the *first* card is turned is not enough: the verdict names the
 * present card, the guidance card and the past card, so one turned card still leaks the
 * other two. The block mounts when every card has been turned, and not before.
 */

export function verdictHeld(totalCards: number, turnedCards: number): boolean {
  if (totalCards <= 0) return false;
  return turnedCards < totalCards;
}

/** The line under a face-down spread: what to do, and how much of it is left. */
export function spreadHint(totalCards: number, turnedCards: number): string | null {
  if (!verdictHeld(totalCards, turnedCards)) return null;
  if (totalCards === 1) return "Tap the card to turn it.";
  if (turnedCards === 0) return "Tap each card to turn it.";
  return `Tap each card to turn it, ${totalCards - turnedCards} to go.`;
}

/**
 * The offset that puts a pill's own left edge at the row's left edge, given the pill
 * offsets and the current scroll. Kept here so a test can hold the rule without a
 * browser: the row never lands mid-pill, whatever it was scrolled to.
 */
export function snapOffset(pillLefts: number[], scrollLeft: number): number {
  if (!pillLefts.length) return Math.max(0, scrollLeft);
  const sorted = [...pillLefts].sort((a, b) => a - b);
  let best = sorted[0];
  for (const left of sorted) if (left <= scrollLeft + 0.5) best = left;
  return Math.max(0, best);
}
