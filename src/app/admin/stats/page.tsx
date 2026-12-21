import type { Metadata } from "next";
import { cookies } from "next/headers";
import { adminStats } from "@/lib/admin/stats";
import { verifySession } from "@/lib/auth/session";
import SignInThenStats from "./SignInThenStats";
import { StatsSources, StatsTable, UsageBreakdown } from "./StatsTable";

export const instant = false;

export const metadata: Metadata = {
  title: "AstroVerse: owner numbers",
  robots: { index: false, follow: false },
};

/**
 * The owner's numbers, for the owner only.
 *
 * Server-rendered from the app's database and the bot's Stars ledger. The session that
 * decides access is the same signed cookie the rest of the app uses; anyone else, signed
 * in or not, gets the sign-in placeholder and then nothing.
 */
export default async function OwnerNumbersPage() {
  let isAdmin = false;
  try {
    const jar = await cookies();
    const token = jar.get("av_session")?.value;
    const session = token ? verifySession(token) : null;
    isAdmin = Boolean(session?.isAdmin);
  } catch {
    isAdmin = false;
  }

  if (!isAdmin) return <SignInThenStats />;

  const stats = await adminStats();
  return (
    <div className="app-shell">
      <div className="screen px-6 pb-16 pt-6">
        <h1 className="serif t-headline leading-[1.15]">Owner numbers</h1>
        <StatsTable stats={stats} />
        <UsageBreakdown stats={stats} />
        <StatsSources stats={stats} />
      </div>
    </div>
  );
}
