"use client";

import AstroLogo from "./AstroLogo";
import ThemePill from "./ThemePill";

// The top brand bar: the mark and the two-tone wordmark on the left, and one
// control on the right that swaps the reading theme. It is fixed so the brand
// stays put while a long screen scrolls under it, and the gap after it keeps the
// bar's 52px in the flow.
export default function AppHeader({
    theme,
    onTheme,
}: {
    theme: "light" | "dark";
    onTheme: (next: "light" | "dark") => void;
}) {
    return (
        <>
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
        {/* The bar is out of the flow now, so this holds its place: without it every screen
            would start 52px higher than it did when the bar was sticky. */}
        <div className="app-header-gap" aria-hidden />
        </>
    );
}
