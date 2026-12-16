/** Sentence case: a capital on the first letter, the rest exactly as written.
 *  The lists the app renders come from the calculations in lower case, and a
 *  list item that starts "hard conversations" reads as a bug, not a style. */
export function cap(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
