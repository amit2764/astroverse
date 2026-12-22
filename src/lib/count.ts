/**
 * The four things worth counting, and nothing else.
 *
 * Each one is a bare increment in the app's own database: a day, a name and one. No id, no
 * device, no session, no cookie, no chart, so two people doing the same thing on the same day
 * are indistinguishable from one person doing it twice. That is deliberate: the point is
 * whether the app works, not who is using it.
 */
import { telegramInitData } from "@/lib/telegram";

export type CountName = "app:open" | "chart:cast" | "card:drawn" | "share:tapped";

export function count(name: CountName): void {
  if (typeof window === "undefined") return;
  try {
    // Telegram signs this, and the server checks the signature before it counts anything:
    // that is what keeps these four numbers from being inflatable from outside the app.
    const initData = telegramInitData();
    if (!initData) return;
    void fetch("/api/counter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, initData }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Counting must never get in the way of the thing it counts.
  }
}
