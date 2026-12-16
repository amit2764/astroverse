"use client";

import { useEffect } from "react";

/** Registers the cache that makes a repeat open instant.
 *
 *  The URL is plain /sw.js with no query string, on purpose. The worker's body
 *  carries the build it belongs to, so a new deploy serves different bytes and
 *  the browser installs it; a query string only ever changed the URL, never the
 *  bytes, which is why a phone holding an older document could never pick up a
 *  new worker from here. */
export function ServiceWorker() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const timer = setTimeout(() => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        /* A browser that refuses the worker still runs the app, just slower. */
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, []);
  return null;
}
