/** Where the consultation button goes. One constant, so the address changes in
 *  one place when there is a dedicated consultation account. */
export const EXPERT_TELEGRAM_URL = "https://t.me/Ak2764";

/** Opens a Telegram link the way the client expects inside the mini app, and
 *  falls back to a new tab in a plain browser. */
export function openTelegramLink(url: string) {
  try {
    const wa = (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void; openLink?: (u: string) => void } } }).Telegram?.WebApp;
    if (wa?.openTelegramLink) {
      wa.openTelegramLink(url);
      return;
    }
    if (wa?.openLink) {
      wa.openLink(url);
      return;
    }
  } catch {
    // Older clients do not expose these; the tab fallback still works.
  }
  window.open(url, "_blank", "noopener,noreferrer");
}
