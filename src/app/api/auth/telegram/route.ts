import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { validateTelegramInitData } from "@/lib/telegram/initData";
import { signSession } from "@/lib/auth/session";
import { getSql } from "@/lib/db/neon";

const BodySchema = z.object({
  initData: z.string().min(1),
});

export async function POST(req: NextRequest) {
  try {
    const body = BodySchema.parse(await req.json());
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken) {
      return NextResponse.json(
        { error: "TELEGRAM_BOT_TOKEN is not configured" },
        { status: 503 }
      );
    }

    const validated = validateTelegramInitData(body.initData, botToken);
    const adminIds = (process.env.ADMIN_TELEGRAM_IDS || "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const isAdmin = adminIds.includes(String(validated.user.id));

    let userId = `tg_${validated.user.id}`;
    const sql = getSql();
    if (sql) {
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
      if (rows[0]?.id) userId = String(rows[0].id);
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
    });
    res.cookies.set("av_session", token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Authentication failed" },
      { status: 401 }
    );
  }
}
