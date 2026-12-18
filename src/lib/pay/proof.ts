"use client";

import { telegramInitData } from "@/lib/telegram";

/**
 * The identity proof a paid request carries with it.
 *
 * Paid content is authorized against the Telegram account the request itself proves, not
 * against a cookie: cookies are ambient, and in one browser a second sign-in - or an older
 * sign-in whose response lands late - can overwrite them under the first one's feet. A body
 * field cannot be overwritten by another request, so the proof rides with the request.
 *
 * Outside Telegram there is no initData, and a paid request from there is refused, which is
 * what it should be.
 */
export function withProof<T extends Record<string, unknown>>(body: T): T & { initData?: string } {
  const initData = telegramInitData();
  return initData ? { ...body, initData } : body;
}
