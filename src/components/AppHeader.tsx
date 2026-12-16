"use client";

import AstroLogo from "./AstroLogo";
import ThemePill from "./ThemePill";

// The top brand bar: the mark and the two-tone wordmark on the left, and one
// control on the right that swaps the reading theme. It is sticky so the brand
// stays put while a long screen scrolls under it.
export default function AppHeader({
    theme,
    onTheme,
}: {
    theme: "light" | "dark";
    onTheme: (next: "light" | "dark") => void;
}) {
    return (
        <header className="app-header">
            <span className="brand-lockup">
                <AstroLogo size={22} />
                <span className="wordmark serif">
                    <span className="wm-a">Astro</span>
                    <span className="wm-v">Verse</span>
                </span>
            </span>
            <ThemePill theme={theme} onTheme={onTheme} />
        </header>
    );
}
