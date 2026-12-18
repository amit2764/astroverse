"use client";

import React from "react";
import { setTheme, useTheme } from "@/lib/theme";
import { haptic } from "@/lib/telegram";

/** The Paper / Night switch. It lives in the brand bar on the main screens and in the topic
 *  header on the reading detail, where the brand bar is hidden.
 *
 *  It reads the theme itself, so a flip repaints the two words in this pill and nothing else:
 *  the page it sits on is not re-rendered. */
export default function ThemePill() {
  const theme = useTheme();
  const next = theme === "light" ? "dark" : "light";
  return (
    <button
      type="button"
      className="theme-pill"
      onClick={() => {
        // The attribute is written before the haptic is asked for, so a slow bridge cannot
        // hold the colours back.
        setTheme(next);
        haptic("light");
      }}
      aria-label={`Switch to the ${next} theme`}
    >
      <span data-on={theme === "light"}>Paper</span>
      <span data-on={theme === "dark"}>Night</span>
    </button>
  );
}
