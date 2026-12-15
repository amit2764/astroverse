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
      message: "No DATABASE_URL set. Charts and readings work without a database.",
      metrics: { totalUsers: 0 },
    });
  }

  try {
    const usersRes = await sql`SELECT COUNT(*)::int AS count FROM users`;
    return NextResponse.json({
      configured: true,
      metrics: { totalUsers: Number(usersRes[0]?.count ?? 0) },
    });
  } catch (err) {
    return NextResponse.json({
      configured: true,
      error: err instanceof Error ? err.message : "Query failed",
      metrics: { totalUsers: 0 },
    });
  }
}
