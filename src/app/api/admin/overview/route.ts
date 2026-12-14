import { NextRequest, NextResponse } from "next/server";
import { verifySession } from "@/lib/auth/session";
import { getSql } from "@/lib/db/neon";

export async function GET(req: NextRequest) {
  const token = req.cookies.get("av_session")?.value;
  const session = token ? verifySession(token) : null;
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const sql = getSql();
  if (!sql) {
    return NextResponse.json({
      configured: false,
      message: "Neon DATABASE_URL is not configured yet.",
      metrics: { totalUsers: 0, activeSubscriptions: 0, totalPurchases: 0 },
    });
  }

  const [usersRes, subsRes, purchasesRes] = await Promise.all([
    sql`SELECT COUNT(*)::int AS count FROM users`,
    sql`SELECT COUNT(*)::int AS count FROM subscriptions WHERE status = 'active'`,
    sql`SELECT COUNT(*)::int AS count FROM purchases WHERE status = 'completed'`,
  ]);

  return NextResponse.json({
    configured: true,
    metrics: {
      totalUsers: Number(usersRes[0]?.count ?? 0),
      activeSubscriptions: Number(subsRes[0]?.count ?? 0),
      totalPurchases: Number(purchasesRes[0]?.count ?? 0),
    },
  });
}
