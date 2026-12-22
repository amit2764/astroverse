"use client";

import React from "react";
import { BirthForm } from "@/components/BirthForm";
import type { BirthProfile } from "@/lib/store";

/**
 * The missing detail, asked for where it was found missing.
 *
 * A reading that cannot be cast because the profile has no birth time should not send
 * anyone back through the whole welcome screen to fix one field. This sheet carries the
 * same form the app already uses, filled in with what is saved, and hands back a profile:
 * the caller saves it, and the reading it came from runs again underneath.
 */
export function BirthDetailsSheet({
  open,
  initial,
  submitLabel,
  onSubmit,
  onClose,
}: {
  open: boolean;
  initial?: Partial<BirthProfile>;
  submitLabel: string;
  onSubmit: (profile: BirthProfile) => void;
  onClose: () => void;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-[70] flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Birth details"
    >
      <button type="button" aria-label="Close" className="absolute inset-0 bg-black/35" onClick={onClose} />
      {/* The bottom padding lives in .birth-sheet, not here: the tab bar is fixed over this
          sheet, and the one button the sheet exists for must not end up behind it. */}
      <div className="birth-sheet relative w-full max-w-[480px] overflow-y-auto rounded-t-[26px] border-t border-[var(--border)] bg-[var(--surface)] px-6 pt-3">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border)]" />
        <h2 className="serif t-title">Your birth details</h2>
        <p className="mt-1 t-secondary text-[var(--text-soft)]">
          What is already saved is filled in. Add the missing part and the reading runs again here.
        </p>
        <div className="mt-4">
          <BirthForm compact hideSystem initial={initial} submitLabel={submitLabel} onSubmit={onSubmit} />
        </div>
      </div>
    </div>
  );
}
