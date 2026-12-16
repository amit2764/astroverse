"use client";

import { useEffect } from "react";

/** Registers the cache that makes a repeat open instant. The build id is part
 *  of the worker's URL, so a new deploy installs a fresh worker and its
 *  activate step drops the previous cache. */
export function ServiceWorker() {
  useEffect(() => {
    if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
    const version = process.env.NEXT_PUBLIC_BUILD_SHA ?? "dev";
    const timer = setTimeout(() => {
      navigator.serviceWorker.register(`/sw.js?v=${version}`, { scope: "/" }).catch(() => {
        /* A browser that refuses the worker still runs the app, just slower. */
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, []);
  return null;
}
