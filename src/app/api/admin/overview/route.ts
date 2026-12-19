import { NextRequest, NextResponse } from "next/server";
import { adminStats } from "@/lib/admin/stats";
import { verifySession } from "@/lib/auth/session";

/**
 * The owner's numbers, for the owner only.
 *
 * The gate is the app's own signed session: without an admin cookie this answers 403 and
 * nothing else. Everything it returns is a count, a total or a date - no user row, no id,
 * no name - so the endpoint cannot be used to look anyone up.
 */
export async function GET(req: NextRequest) {
  const token = req.cookies.get("av_session")?.value;
  const session = token ? verifySession(token) : null;
  if (!session || !session.isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const stats = await adminStats();
  return NextResponse.json(
    {
      configured: stats.accounts.counted,
      metrics: { totalUsers: stats.accounts.total ?? 0 },
      stats,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
