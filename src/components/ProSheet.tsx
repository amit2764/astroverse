"use client";

import React, { useState } from "react";
import { closePaywall, unlockPro, usePro, type ProSnapshot, type ProReason } from "@/lib/pro";
import { haptic, isTelegramClient } from "@/lib/telegram";
import { BOT_URL, openTelegramLink } from "@/lib/links";
import { Banner } from "@/components/ui";
import { LockGlyph } from "@/components/LockGlyph";

/** What the sheet says it was opened for. One line, because the sheet is about the thing
 *  that was just tapped, not about the product in general. */
const REASON: Record<ProReason, string> = {
  method: "That method is part of Pro.",
  compare: "The ruling that compares every method is part of Pro.",
  match: "Match is part of Pro.",
  period: "The week, the month and the year are part of Pro.",
  settings: "One payment, and everything opens.",
};

const INCLUDED = [
  "The thirteen methods beyond Western, Vedic and Tarot",
  "Every method, one question: the ruling that compares them",
  "Match, and the week, month and year ahead",
];

/** The terms, in Telegram's in-app browser inside the client, in a new tab everywhere else.
 *  A relative address is not enough for openLink, so the origin is put in front of it. */
function openTerms() {
  const url = `${window.location.origin}/terms`;
  try {
    const wa = (window as unknown as { Telegram?: { WebApp?: { openLink?: (u: string) => void } } })
      .Telegram?.WebApp;
    if (wa?.openLink) {
      wa.openLink(url);
      return;
    }
  } catch {
    // A client that rejects this still gets the tab below.
  }
  window.open(url, "_blank", "noopener,noreferrer");
}

export function ProSheet() {
  const pro = usePro();
  if (!pro.open) return null;
  // Mounted only while the sheet is up, so the agreement starts unticked every time.
  return <ProSheetBody pro={pro} />;
}

function ProSheetBody({ pro }: { pro: ProSnapshot }) {
  const [agreed, setAgreed] = useState(false);
  const unlocked = pro.status === "pro";
  // Sign-in could not be confirmed: nothing is proven about this account, so nothing can be
  // bought and no paid state is shown.
  const unconfirmed = pro.status === "unavailable";
  // A browser tab is not the client. It has no signed identity to prove, so Telegram will not
  // make an invoice for it: a price button here can only end in a refusal, and a refusal after
  // a tap reads as a broken app. The one honest action is the way into the app. The sheet is
  // only ever mounted after a tap, so asking the window here is safe.
  const onWeb = !isTelegramClient();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="AstroVerse Pro"
    >
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/35"
        onClick={() => {
          haptic("light");
          closePaywall();
        }}
      />
      <div className="relative w-full max-w-[480px] rounded-t-[26px] border-t border-[var(--border)] bg-[var(--surface)] px-6 pb-[calc(var(--safe-bottom)+18px)] pt-3">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[var(--border)]" />
        <h2 className="serif t-title">{unlocked ? "Pro is on" : "AstroVerse Pro"}</h2>
        <p className="mt-1 t-secondary text-[var(--text-soft)]">
          {unlocked ? "Everything below is open on this account." : REASON[pro.reason]}
        </p>

        <ul className="mt-4 space-y-2 border-t border-[var(--border)] pt-4">
          {INCLUDED.map((line) => (
            <li key={line} className="flex items-start gap-2 t-meta text-[var(--text)]">
              <LockGlyph className="mt-[3px] shrink-0 text-[var(--badge-yes-text)]" />
              <span>{line}</span>
            </li>
          ))}
        </ul>

        {pro.message ? (
          <div className="mt-4">
            <Banner tone="error">{pro.message}</Banner>
          </div>
        ) : null}

        <div className="mt-5 space-y-2 border-t border-[var(--border)] pt-4">
          {onWeb ? (
            <>
              <button
                type="button"
                className="btn btn-primary btn-sentence"
                onClick={() => {
                  haptic("light");
                  openTelegramLink(BOT_URL);
                }}
              >
                Open in Telegram
              </button>
              <p className="t-meta text-[var(--muted)]">
                Pro is {pro.price} Stars, paid inside Telegram.
              </p>
            </>
          ) : unlocked ? (
            <button type="button" className="btn btn-secondary" onClick={closePaywall}>
              Back to the app
            </button>
          ) : (
            <>
              {/* Telegram requires the buyer to have read and agreed to the terms before the
                  purchase, so the agreement is a tick and the invoice is not made without it. */}
              <label className="terms-agree">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(event) => {
                    haptic("selectionChanged");
                    setAgreed(event.target.checked);
                  }}
                />
                <span>
                  I have read the{" "}
                  <button
                    type="button"
                    className="terms-link"
                    onClick={() => {
                      haptic("light");
                      openTerms();
                    }}
                  >
                    terms
                  </button>{" "}
                  and agree to pay {pro.price} Stars once.
                </span>
              </label>
              <button
                type="button"
                className="btn btn-primary"
                disabled={pro.busy || !agreed || unconfirmed}
                onClick={() => {
                  haptic("light");
                  void unlockPro();
                }}
              >
                {pro.busy ? "Opening Telegram" : `Unlock Pro · ${pro.price} Stars`}
              </button>
              <p className="t-meta text-[var(--muted)]">
                {unconfirmed
                  ? "Your Telegram account could not be confirmed just now, so nothing can be unlocked. Close and open AstroVerse again."
                  : `One payment, no renewal. Refunds and payment help: @Ak2764 or /paysupport in the bot. Telegram support cannot help with purchases made here.`}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
