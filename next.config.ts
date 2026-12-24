import type { NextConfig } from "next";
import { mkdirSync, writeFileSync } from "node:fs";
import { panchangFor } from "./src/lib/astrology/panchang";
import { appDayIso } from "./src/lib/app-day";

// The day's panchang depends only on the date, so it is written as a plain file
// for the days ahead while the build runs: a cold open then reads a static JSON
// from the CDN instead of waking a function.
function writeDayFiles() {
  try {
    mkdirSync("public/day", { recursive: true });
    const now = new Date();
    for (let i = 0; i < 5; i += 1) {
      // The dates are the reader's, not UTC's: at 02:00 IST the next day's file has to
      // exist, because that is the file the app will ask for.
      const date = appDayIso(new Date(now.getTime() + i * 86400000));
      const midday = new Date(`${date}T12:00:00+05:30`);
      const panchang = panchangFor(midday, 25.44478, 81.84322, 330);
      writeFileSync(`public/day/${date}.json`, JSON.stringify({ date, panchang }));
    }
  } catch {
    // A build that cannot write the files still serves them from the route.
  }
}
writeDayFiles();

const commit = process.env.VERCEL_GIT_COMMIT_SHA ?? process.env.GIT_COMMIT_SHA ?? "local";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  env: {
    // Stamped into the bundle at build time, so the Settings sheet can show
    // exactly which build the phone is running.
    NEXT_PUBLIC_BUILD_SHA: commit.slice(0, 7),
    NEXT_PUBLIC_BUILD_TIME: new Date().toISOString(),
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // The HTML shell must never be served from a cache: the hashed assets under
  // /_next are immutable and stay cached, but a stale shell is what makes a
  // reopened mini app show an old build.
  async headers() {
    return [
      {
        // The worker itself is never cached, so a new build's worker lands.
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, max-age=0" }],
      },
      {
        // The day files are written at build time and change once a day.
        source: "/day/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, s-maxage=86400" }],
      },
      {
        // Plates and fonts never change under the same name.
        source: "/topics/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // A mini app is not always rendered on its own origin: Telegram Web hosts it
        // inside an iframe on web.telegram.org, and a browser treats the app's requests
        // from there as cross-origin. Without these headers every POST from that window
        // dies at the browser with "Failed to fetch" and no server message at all - the
        // failure looks like the app is broken when the server never saw the request.
        source: "/api/:path*",
        headers: [
          { key: "Access-Control-Allow-Origin", value: "https://web.telegram.org" },
          { key: "Access-Control-Allow-Methods", value: "GET, POST, OPTIONS" },
          { key: "Access-Control-Allow-Headers", value: "content-type" },
          { key: "Access-Control-Allow-Credentials", value: "true" },
          { key: "Vary", value: "Origin" },
        ],
      },
      {
        source: "/((?!_next/static|_next/image|favicon.ico).*)",
        headers: [
          { key: "Cache-Control", value: "no-store, no-cache, must-revalidate, max-age=0" },
          { key: "Pragma", value: "no-cache" },
        ],
      },
    ];
  },
};

export default nextConfig;
