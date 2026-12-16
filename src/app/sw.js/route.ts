import { NextResponse } from "next/server";
import { serviceWorkerSource } from "@/lib/service-worker-source";

/** The deploy this worker belongs to, written into its body. VERCEL_GIT_COMMIT_SHA
 *  is set by Vercel on every build; the local fallbacks keep a dev build working
 *  without inventing a version that looks like a deploy. */
function buildVersion(): string {
  return process.env.VERCEL_GIT_COMMIT_SHA || process.env.NEXT_PUBLIC_BUILD_SHA || "dev";
}

export const dynamic = "force-static";

export function GET() {
  return new NextResponse(serviceWorkerSource(buildVersion()), {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      // The bytes have to be re-read on every navigation, or a phone keeps the
      // worker it already has and never installs the new one.
      "Cache-Control": "no-cache, no-store, must-revalidate",
      "Service-Worker-Allowed": "/",
    },
  });
}
