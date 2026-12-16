import type { NextConfig } from "next";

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
        // Plates and fonts never change under the same name.
        source: "/topics/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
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
