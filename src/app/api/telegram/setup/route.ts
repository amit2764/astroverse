import { NextResponse } from "next/server";
import { APP_URL, botToken, webhookSecret } from "@/lib/pay/server";
import { bot, type WebhookInfo } from "@/lib/pay/bot-api";
import { setBotProfile } from "@/lib/pay/bot-profile";

const WEBHOOK_URL = `${APP_URL}/api/telegram/webhook`;

/**
 * Points the bot at this deployment, once.
 *
 * The token lives only in the deployment's environment, so this is how the webhook gets
 * registered without anyone handling it. It is idempotent, it can only ever register this
 * app's own address, and it refuses to replace a webhook that already points somewhere
 * else rather than taking another deployment's updates.
 *
 * It also writes the bot's public face - the short description, the description and the
 * command list - because Telegram search and every directory read those, and a bot with
 * none of them shows as a blank card. Each value is read back, so the response says what
 * Telegram holds, not what was asked for. No photo: the Bot API has no method for a bot's
 * profile picture, so that stays in BotFather.
 */
export async function POST() {
  const token = botToken();
  if (!token) {
    return NextResponse.json(
      { configured: false, webhook: false, error: "TELEGRAM_BOT_TOKEN is not set on this deployment." },
      { status: 503 }
    );
  }

  // The webhook is checked before anything is written. If it belongs to another
  // deployment this route stops here and touches nothing at all: not replacing someone
  // else's webhook outranks writing the profile in the same call.
  const before = await bot<WebhookInfo>(token, "getWebhookInfo");
  if (!before.ok) {
    return NextResponse.json(
      { configured: true, webhook: false, error: before.description },
      { status: 502 }
    );
  }

  const current = before.result?.url ?? "";
  if (current && current !== WEBHOOK_URL) {
    return NextResponse.json({
      configured: true,
      webhook: false,
      reason: "Another webhook is already set, so nothing was changed.",
      url: current,
    });
  }

  const profile = await setBotProfile(token);

  /**
   * The menu button is the other way into the app, and the one behind the Open App control in
   * the chat. If it holds a malformed address, every open fails no matter what the message
   * buttons say, so it is read, reset to this deployment's plain address, and read back.
   * Nothing here puts a query string or a path on it: that is what broke opening once already.
   */
  const menuBefore = await bot<{ type?: string; url?: string; text?: string }>(token, "getChatMenuButton");
  let menu: { before: string | null; after: string | null; matches: boolean; error?: string } = {
    before: menuBefore.ok ? (menuBefore.result?.url ?? menuBefore.result?.type ?? null) : null,
    after: null,
    matches: false,
  };
  if (!menuBefore.ok) {
    menu.error = menuBefore.description;
  } else if (menuBefore.result?.url !== APP_URL) {
    const set = await bot<boolean>(token, "setChatMenuButton", {
      menu_button: { type: "web_app", text: "Open AstroVerse", web_app: { url: APP_URL } },
    });
    if (!set.ok) menu.error = set.description;
    const after = await bot<{ type?: string; url?: string }>(token, "getChatMenuButton");
    if (after.ok) {
      menu.after = after.result?.url ?? after.result?.type ?? null;
      menu.matches = menu.after === APP_URL;
    } else {
      menu.error = after.description;
    }
  } else {
    menu.after = menu.before;
    menu.matches = true;
  }

  if (current !== WEBHOOK_URL) {
    const set = await bot<boolean>(token, "setWebhook", {
      url: WEBHOOK_URL,
      secret_token: webhookSecret(token),
      allowed_updates: ["message", "pre_checkout_query"],
    });
    if (!set.ok) {
      return NextResponse.json(
        { configured: true, webhook: false, error: set.description, profile },
        { status: 502 }
      );
    }
  }

  const after = await bot<WebhookInfo>(token, "getWebhookInfo");
  if (!after.ok) {
    return NextResponse.json(
      { configured: true, webhook: false, error: after.description, profile },
      { status: 502 }
    );
  }

  return NextResponse.json({
    configured: true,
    webhook: after.result?.url === WEBHOOK_URL,
    url: after.result?.url ?? null,
    pending: after.result?.pending_update_count ?? 0,
    lastError: after.result?.last_error_message ?? null,
    menu,
    profile,
  });
}
