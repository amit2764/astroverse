import { NextResponse } from "next/server";
import { APP_URL, botToken, webhookSecret } from "@/lib/pay/server";
import { bot, type WebhookInfo } from "@/lib/pay/bot-api";

const WEBHOOK_URL = `${APP_URL}/api/telegram/webhook`;

/**
 * Points the bot at this deployment, once.
 *
 * The token lives only in the deployment's environment, so this is how the webhook gets
 * registered without anyone handling it. It is idempotent, it can only ever register this
 * app's own address, and it refuses to replace a webhook that already points somewhere
 * else rather than taking another deployment's updates.
 */
export async function POST() {
  const token = botToken();
  if (!token) {
    return NextResponse.json(
      { configured: false, webhook: false, error: "TELEGRAM_BOT_TOKEN is not set on this deployment." },
      { status: 503 }
    );
  }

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

  if (current !== WEBHOOK_URL) {
    const set = await bot<boolean>(token, "setWebhook", {
      url: WEBHOOK_URL,
      secret_token: webhookSecret(token),
      allowed_updates: ["message", "pre_checkout_query"],
    });
    if (!set.ok) {
      return NextResponse.json(
        { configured: true, webhook: false, error: set.description },
        { status: 502 }
      );
    }
  }

  const after = await bot<WebhookInfo>(token, "getWebhookInfo");
  if (!after.ok) {
    return NextResponse.json(
      { configured: true, webhook: false, error: after.description },
      { status: 502 }
    );
  }

  return NextResponse.json({
    configured: true,
    webhook: after.result?.url === WEBHOOK_URL,
    url: after.result?.url ?? null,
    pending: after.result?.pending_update_count ?? 0,
    lastError: after.result?.last_error_message ?? null,
  });
}
