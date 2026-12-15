/**
 * The one place the "Talk to Founder" card points. Change this line to move the
 * card to another channel; nothing else in the app needs to know.
 */
export const FOUNDER_CHAT = "tg://user?id=554453886";

/** Opened only when Telegram refuses the direct chat link inside the mini app. */
export const FOUNDER_FALLBACK = "https://t.me/AstroVerseMini_bot";

/**
 * Opens a real conversation with the founder. Inside Telegram the mini app
 * cannot navigate to a tg:// URL through window.location, so the WebApp bridge
 * gets first refusal; if it throws or is missing, the direct link is tried, and
 * the bot chat is the last resort.
 */
export function openFounderChat(): void {
  const bridge = (window as unknown as {
    Telegram?: { WebApp?: { openTelegramLink?: (url: string) => void } };
  }).Telegram?.WebApp;
  if (bridge?.openTelegramLink) {
    try {
      bridge.openTelegramLink(FOUNDER_CHAT);
      return;
    } catch {
      // fall through
    }
  }
  try {
    window.location.href = FOUNDER_CHAT;
    return;
  } catch {
    // fall through
  }
  if (bridge?.openTelegramLink) {
    try {
      bridge.openTelegramLink(FOUNDER_FALLBACK);
      return;
    } catch {
      // fall through
    }
  }
  window.open(FOUNDER_FALLBACK, "_blank");
}
