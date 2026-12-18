import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { CHANNEL, channelToken, keyMatches, postToChannel } from "@/lib/telegram/channel";
import { clientKey, rateLimit } from "@/lib/rate-limit";

const Body = z.object({
  /** What goes out. Written on the day, never baked into a build. */
  text: z.string().trim().min(1).max(4000),
  /** Off when the message should not carry a link card. */
  preview: z.boolean().optional(),
});

/**
 * Posts one message into the channel.
 *
 * The bearer is the bot's own token; the route derives its key from it, so nothing extra
 * lives in the environment and nothing has to be written down. The channel is a setting.
 * When Telegram refuses - the bot not in the channel, not an administrator, no post
 * permission - the refusal is returned as Telegram worded it, with the one thing to do
 * about it, because that is the failure that shows up first.
 */
export async function POST(req: NextRequest) {
  const limit = rateLimit(clientKey(req, "channel"), 10, 60_000);
  if (!limit.ok) {
    return NextResponse.json({ error: "Too many posts at once." }, { status: 429 });
  }

  const token = channelToken();
  if (!token) {
    return NextResponse.json(
      { error: "TELEGRAM_BOT_TOKEN is not set on this deployment." },
      { status: 503 }
    );
  }

  const presented = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "").trim();
  if (!keyMatches(presented, token)) {
    return NextResponse.json({ error: "That key is not the key for this bot." }, { status: 401 });
  }

  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await req.json());
  } catch {
    return NextResponse.json(
      { error: "Send { text } - one to four thousand characters." },
      { status: 400 }
    );
  }

  const result = await postToChannel(token, body.text, { preview: body.preview });
  if (!result.ok) {
    return NextResponse.json({ ...result, channel: CHANNEL }, { status: 502 });
  }
  return NextResponse.json({ ...result, channel: CHANNEL });
}
