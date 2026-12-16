"use client";

import React from "react";

/** The Paper / Night switch. It lives in the brand bar on the main screens and in the topic
 *  header on the reading detail, where the brand bar is hidden. */
export default function ThemePill({
  theme,
  onTheme,
}: {
  theme: "light" | "dark";
  onTheme: (next: "light" | "dark") => void;
}) {
  const next = theme === "light" ? "dark" : "light";
  return (
    <button
      type="button"
      className="theme-pill"
      onClick={() => onTheme(next)}
      aria-label={`Switch to the ${next} theme`}
    >
      <span data-on={theme === "light"}>Paper</span>
      <span data-on={theme === "dark"}>Night</span>
    </button>
  );
}
