import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { validateTelegramInitData } from "@/lib/telegram/initData";
import { signSession } from "@/lib/auth/session";
import { getSql } from "@/lib/db/neon";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { SOURCE_COOKIE, cleanSource, sourceRecord } from "@/lib/attribution";

const BodySchema = z.object({
  initData: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const limit = rateLimit(clientKey(req, "auth"), 30, 60_000);
  if (!limit.ok) {
    return NextResponse.json({ error: "Too many sign-in attempts." }, { status: 429 });
  }

  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(await req.json());
  } catch {
    return NextResponse.json({ error: "Malformed sign-in request" }, { status: 400 });
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    return NextResponse.json(
      { error: "Sign-in is not configured on this deployment (TELEGRAM_BOT_TOKEN missing)." },
      { status: 503 }
    );
  }

  let validated;
  try {
    validated = validateTelegramInitData(body.initData, botToken);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sign-in failed" },
      { status: 401 }
    );
  }

  const adminIds = (process.env.ADMIN_TELEGRAM_IDS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const isAdmin = adminIds.includes(String(validated.user.id));

  // The session does not depend on the database. If DATABASE_URL is set but the
  // schema is not migrated yet, sign-in must still work, so failures are local.
  let userId = `tg_${validated.user.id}`;
  let persisted = false;
  const sql = getSql();
  if (sql) {
    try {
      const rows = await sql`
        INSERT INTO users (telegram_id, telegram_username, first_name, last_name, language_code, referral_code)
        VALUES (
          ${validated.user.id},
          ${validated.user.username ?? null},
          ${validated.user.first_name},
          ${validated.user.last_name ?? null},
          ${validated.user.language_code ?? "en"},
          ${`AV${validated.user.id}`}
        )
        ON CONFLICT (telegram_id) DO UPDATE SET
          telegram_username = EXCLUDED.telegram_username,
          first_name = EXCLUDED.first_name,
          last_name = EXCLUDED.last_name,
          updated_at = NOW()
        RETURNING id
      `;
      if (rows[0]?.id) {
        userId = String(rows[0].id);
        persisted = true;
      }
    } catch (err) {
      console.error("telegram auth: user upsert failed", err instanceof Error ? err.message : err);
    }
  }

  const token = signSession({
    userId,
    telegramId: validated.user.id,
    isAdmin,
  });

  const res = NextResponse.json({
    authenticated: true,
    user: {
      id: userId,
      firstName: validated.user.first_name,
      username: validated.user.username,
      isAdmin,
    },
    persisted,
  });
  // Where the link came from, if Telegram was told: the tag it carried and when it was
  // seen. Nothing about the chart, the question or the person goes in here.
  const source = cleanSource(validated.startParam);
  if (source) {
    res.cookies.set(SOURCE_COOKIE, sourceRecord(source), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 90,
    });
  }

  res.cookies.set("av_session", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
