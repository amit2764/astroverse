import { describe, expect, it } from "vitest";
import { LEAN_BODY, LEAN_NOTE, LEAN_SUBTITLE, LEAN_TITLE } from "@/lib/lean-copy";

/**
 * His 00:50 brief, word for word. These are his sentences, not the app's, so they are pinned
 * exactly: the dashes, the quotation marks around lean, the capitalisation of Yes, No and
 * Mixed. A reworded explanation is a different promise to the reader.
 */
describe("the lean explanation is his copy", () => {
  it("keeps the title, body, note and subtitle exactly as he wrote them", () => {
    expect(LEAN_TITLE).toBe('What a "lean" means');
    expect(LEAN_BODY).toBe(
      "A lean is how one method's rule tilts on your question right now—toward Yes, No, or Mixed. It is a directional signal based on that method's logic, not a guarantee or fixed prediction."
    );
    expect(LEAN_NOTE).toBe(
      "Because some methods read the same sky or chart, agreement across methods is a helpful check—not automatic proof."
    );
    expect(LEAN_SUBTITLE).toBe(
      "Each method votes Yes, No, or Mixed from its own rule—showing where methods agree or pull apart."
    );
  });

  it("says Yes, No and Mixed with his capitalisation", () => {
    expect(LEAN_BODY).toContain("Yes, No, or Mixed");
    expect(LEAN_SUBTITLE).toContain("Yes, No, or Mixed");
  });
});
