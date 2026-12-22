/** Where the consultation button goes. One constant, so the address changes in
 *  one place when there is a dedicated consultation account. */
export const EXPERT_TELEGRAM_URL = "https://t.me/Ak2764";

/** The bot itself, with no tag on it. This is where someone outside the client is
 *  sent: Stars can only be spent inside Telegram, so the site's job is to hand them
 *  over to the app, not to offer a button that cannot finish. */
export const BOT_URL = "https://t.me/AstroVerseMini_bot";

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
