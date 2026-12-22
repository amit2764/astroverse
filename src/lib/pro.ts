"use client";

/**
 * What this device has, and how it buys it.
 *
 * The status comes from the server, which reads the signed cookie it issued after checking
 * the payment against Telegram's own ledger. This store never decides that someone has
 * paid: it asks, and it shows the sheet while the answer is being bought.
 */

import { useSyncExternalStore } from "react";
import { PRODUCT } from "@/lib/pay/config";
import { isTelegramClient, openInvoiceLink, telegramInitData } from "@/lib/telegram";
import { setCacheOwner } from "@/lib/reading-cache";

export type ProReason = "method" | "compare" | "match" | "period" | "settings";
export type ProStatus = "loading" | "free" | "pro" | "unavailable";

export interface ProSnapshot {
  status: ProStatus;
  /** The owner's own account: never shown a pay sheet, and everything opens for him. */
  admin: boolean;
  /** Whether the sheet is up, and what it was opened for. */
  open: boolean;
  reason: ProReason;
  busy: boolean;
  message: string | null;
  price: number;
}

const SERVER_SNAPSHOT: ProSnapshot = {
  status: "loading",
  admin: false,
  open: false,
  reason: "method",
  busy: false,
  message: null,
  price: PRODUCT.stars,
};

let snapshot: ProSnapshot = SERVER_SNAPSHOT;
const listeners = new Set<() => void>();
let started = false;

function emit(next: Partial<ProSnapshot>) {
  snapshot = { ...snapshot, ...next };
  listeners.forEach((listener) => listener());
}

export function subscribePro(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function getProSnapshot(): ProSnapshot {
  return snapshot;
}

export function getProServerSnapshot(): ProSnapshot {
  return SERVER_SNAPSHOT;
}

async function refresh() {
  const initData = telegramInitData();
  if (!initData) {
    // Outside Telegram there is no identity to prove, so nothing here is paid and nothing
    // cached here belongs to anyone. Free use is unaffected; the gates answer on the server.
    //
    // Inside Telegram with no initData is different: the client handed us none, or a sign-in
    // that failed has already cleared it. Nothing is proven there either, but it is not
    // free-to-buy - the sheet says the account could not be confirmed and the button stays
    // shut, rather than offering a purchase the server will refuse.
    setCacheOwner(null);
    // The client object exists in an ordinary browser too - telegram-web-app.js defines it
    // everywhere - so the object alone does not make this Telegram. A browser is free, and
    // the sheet hands it over to the app; only a real client that withheld initData is
    // "unavailable".
    emit({ status: isTelegramClient() ? "unavailable" : "free" });
    return;
  }
  try {
    // The paid answer comes from an identity proven on this open. A session or a grant
    // left in the browser by another account must never show paid state, so this signs in
    // first and takes the answer from that same response.
    const res = await fetch("/api/auth/telegram", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData }),
    });
    if (!res.ok) {
      // Sign-in failed: nothing is proven, so nothing is paid, nothing can be bought, and
      // anything the previous account cached is dropped.
      setCacheOwner(null);
      emit({ status: "unavailable" });
      return;
    }
    const data = (await res.json()) as {
      paid?: boolean;
      user?: { id?: string; isAdmin?: boolean };
    };
    // The on-device answers belong to the account that just signed in; a different one
    // starts with an empty cache rather than reading the last person's.
    setCacheOwner(data.user?.id ?? null);
    emit({ status: data.paid ? "pro" : "free", admin: Boolean(data.user?.isAdmin) });
  } catch {
    emit({ status: "unavailable" });
  }
}

/** The sheet and every gate read this. */
export function usePro(): ProSnapshot {
  return useSyncExternalStore(subscribePro, getProSnapshot, getProServerSnapshot);
}

export function initPro() {
  if (started || typeof window === "undefined") return;
  started = true;
  void refresh();
}

export function openPaywall(reason: ProReason) {
  emit({ open: true, reason, message: null });
  // One anonymous ping, so the owner can see how often the wall is reached. No id, no
  // identity, nothing stored about the person: a counter in the app's own database.
  try {
    void fetch("/api/counter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "paywall" }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Counting must never get in the way of the sheet.
  }
}

export function closePaywall() {
  if (snapshot.busy) return;
  emit({ open: false, message: null });
}

/** Buys it: an invoice from the server, Telegram's own payment sheet, then the server
 *  confirms against the ledger before anything unlocks. */
export async function unlockPro() {
  if (snapshot.busy) return;
  const initData = telegramInitData();
  if (!initData) {
    emit({ message: "Open AstroVerse inside Telegram to unlock." });
    return;
  }
  emit({ busy: true, message: null });
  try {
    const res = await fetch("/api/pay/invoice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ initData, terms: true }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      link?: string;
      paid?: boolean;
      alreadyPaid?: boolean;
      error?: string;
    };
    if (res.ok && data.paid) {
      // The account already holds it: restored from the ledger, or already unlocked here.
      // No payment sheet opens, because there is nothing to pay for.
      emit({ status: "pro", busy: false, open: false, message: null });
      return;
    }
    if (!res.ok || !data.link) {
      emit({ busy: false, message: data.error ?? "Could not open the payment." });
      return;
    }

    const status = await new Promise<string>((resolve) => {
      let settled = false;
      const settle = (value: string) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };
      openInvoiceLink(data.link!, settle);
      window.setTimeout(() => settle("timeout"), 180000);
    });

    if (status !== "paid") {
      emit({
        busy: false,
        message:
          status === "cancelled"
            ? "Payment cancelled."
            : status === "timeout"
              ? "The payment sheet closed without an answer."
              : "That payment did not complete.",
      });
      return;
    }

    // The ledger can carry the transaction a moment after the sheet closes.
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const confirmed = await fetch("/api/pay/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ initData }),
      });
      const result = (await confirmed.json().catch(() => ({}))) as { paid?: boolean };
      if (result.paid) {
        emit({ status: "pro", busy: false, open: false, message: null });
        return;
      }
      await new Promise((resolve) => window.setTimeout(resolve, 1500));
    }
    emit({
      busy: false,
      message: "Paid. Unlocking can take a minute: open AstroVerse again and it will be on.",
    });
  } catch {
    emit({ busy: false, message: "Could not reach the payment service." });
  }
}
