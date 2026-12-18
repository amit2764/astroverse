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
import { openInvoiceLink, telegramInitData } from "@/lib/telegram";

export type ProReason = "method" | "compare" | "match" | "period" | "settings";
export type ProStatus = "loading" | "free" | "pro" | "unavailable";

export interface ProSnapshot {
  status: ProStatus;
  /** Whether the sheet is up, and what it was opened for. */
  open: boolean;
  reason: ProReason;
  busy: boolean;
  message: string | null;
  price: number;
}

const SERVER_SNAPSHOT: ProSnapshot = {
  status: "loading",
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
  try {
    const res = await fetch("/api/pay/status", { cache: "no-store" });
    if (!res.ok) {
      emit({ status: "unavailable" });
      return;
    }
    const data = (await res.json()) as { paid?: boolean; price?: number; configured?: boolean };
    emit({
      status: data.paid ? "pro" : data.configured === false ? "unavailable" : "free",
      price: data.price ?? PRODUCT.stars,
    });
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
    const data = (await res.json().catch(() => ({}))) as { link?: string; error?: string };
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
