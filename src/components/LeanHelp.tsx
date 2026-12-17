"use client";

import React, { useId, useState } from "react";
import { LEAN_BODY, LEAN_NOTE, LEAN_TITLE } from "@/lib/lean-copy";

/**
 * The ? beside the word lean, and the explanation it opens.
 *
 * The callout is a block in the flow rather than a floating panel: it is read on a phone in
 * a 480px frame, and an absolutely placed panel opened from a trigger near the right edge
 * ran off the screen. Here it simply opens under the row it belongs to, in his words.
 */
export function useLeanExplainer() {
  const [open, setOpen] = useState(false);
  const id = useId();
  return { open, id, toggle: () => setOpen((value) => !value) };
}

export function LeanTrigger({
  open,
  toggle,
  id,
  className = "",
}: {
  open: boolean;
  toggle: () => void;
  id: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      className={`lean-help-btn ${className}`.trim()}
      aria-expanded={open}
      aria-controls={id}
      aria-label="What a lean means"
      onClick={toggle}
    >
      Lean <span className="lean-help-q" aria-hidden>?</span>
    </button>
  );
}

export function LeanCallout({ open, id }: { open: boolean; id: string }) {
  if (!open) return null;
  return (
    <div className="lean-pop" id={id} role="note" aria-label={LEAN_TITLE}>
      <p className="lean-pop-title">{LEAN_TITLE}</p>
      <p className="lean-pop-body">{LEAN_BODY}</p>
      <p className="lean-pop-note">{LEAN_NOTE}</p>
    </div>
  );
}
