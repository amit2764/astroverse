import crypto from "node:crypto";
import { bot } from "@/lib/pay/bot-api";

/**
 * Posting into the channel.
 *
 * One place holds the channel and the check, so the address is a setting rather than a
 * string scattered through the app, and the content comes from the caller: what goes out
 * is written on the day, not baked into a build.
 */

/** The token, read here rather than borrowed from the payment code: posting to the channel
 *  and taking money are separate jobs and should not share a module. */
export function channelToken(): string | null {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  return token && token.length > 20 ? token : null;
}

/** The channel the bot posts into. Set TELEGRAM_CHANNEL to change it. */
export const CHANNEL = process.env.TELEGRAM_CHANNEL || "@astroversehub";

/**
 * The key a caller has to present. Derived from the bot token, so the only people who can
 * post are the people who already hold the bot: nothing extra lives in the environment,
 * and nothing is written down in the repo.
 */
export function channelKey(secret: string): string {
  return crypto.createHash("sha256").update(`astroverse-channel:${secret}`).digest("hex");
}

/** Constant-time comparison of two derived keys, so a wrong key cannot be narrowed down. */
export function keyMatches(presented: string | null, token: string): boolean {
  if (!presented) return false;
  const given = Buffer.from(channelKey(presented.trim()));
  const want = Buffer.from(channelKey(token));
  return given.length === want.length && crypto.timingSafeEqual(given, want);
}

export interface ChannelPost {
  ok: boolean;
  chat: string;
  messageId?: number;
  /** Telegram's own words when it refused, so the failure is never a guess. */
  error?: string;
  /** What the bot is in that channel, when that could be read. */
  membership?: string;
  hint?: string;
}

/** Turns Telegram's refusal into the one thing to do about it. */
export function explainFailure(error: string, membership: string | null): string | undefined {
  const text = error.toLowerCase();
  if (text.includes("not an administrator")) {
    return "The bot is in the channel but is not an administrator. Make it an administrator with post permission.";
  }
  if (text.includes("not a member") || text.includes("chat not found") || text.includes("member")) {
    return "The bot cannot see that channel. Add it to the channel as an administrator with post permission.";
  }
  if (text.includes("no rights to send")) {
    return "The bot is an administrator but cannot post. Give it permission to post messages.";
  }
  if (membership === null) {
    return "The bot could not read its own membership of the channel.";
  }
  return undefined;
}

/** Posts one message, and says exactly what went wrong when it cannot. */
export async function postToChannel(
  token: string,
  text: string,
  options: { preview?: boolean } = {}
): Promise<ChannelPost> {
  const sent = await bot<{ message_id?: number; chat?: { username?: string } }>(token, "sendMessage", {
    chat_id: CHANNEL,
    text,
    ...(options.preview === false
      ? { link_preview_options: { is_disabled: true } }
      : {}),
  });

  if (sent.ok) {
    return { ok: true, chat: CHANNEL, messageId: sent.result?.message_id };
  }

  // The refusal is reported as Telegram worded it. The membership read is only there to
  // say whether the bot is absent or merely not an administrator.
  let membership: string | null = null;
  const me = await bot<{ id?: number }>(token, "getMe");
  if (me.ok && me.result?.id) {
    const member = await bot<{ status?: string }>(token, "getChatMember", {
      chat_id: CHANNEL,
      user_id: me.result.id,
    });
    membership = member.ok ? member.result?.status ?? null : null;
  }

  return {
    ok: false,
    chat: CHANNEL,
    error: sent.description,
    membership: membership ?? undefined,
    hint: explainFailure(sent.description, membership),
  };
}
