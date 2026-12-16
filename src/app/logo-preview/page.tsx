"use client";

import { useEffect, useState } from "react";
import AstroLogo from "../../components/AstroLogo";
import AppHeader from "../../components/AppHeader";

export default function LogoPreview() {
    const [theme, setTheme] = useState<"light" | "dark">("light");
    useEffect(() => {
        document.documentElement.dataset.theme = theme;
        document.documentElement.style.setProperty("color-scheme", theme);
    }, [theme]);
    return (
        <div className="mx-auto w-full max-w-[520px] px-6 py-6">
            <AppHeader theme={theme} onTheme={setTheme} />
            <p className="t-meta mt-6 uppercase tracking-[0.18em] text-[var(--muted)]">The mark, {theme}</p>
            <div className="mt-4 flex items-end gap-6">
                {[22, 56, 160].map((s) => (
                    <div key={s} className="flex flex-col items-center gap-2">
                        <AstroLogo size={s} />
                        <span className="t-meta text-[var(--muted)]">{s}</span>
                    </div>
                ))}
            </div>
            <p className="t-meta mt-8 uppercase tracking-[0.18em] text-[var(--muted)]">The lockup</p>
            <div className="mt-3 rounded-[18px] border border-[var(--border)] bg-[var(--surface)] px-4 py-3">
                <span className="brand-lockup">
                    <AstroLogo size={22} />
                    <span className="wordmark serif">
                        <span className="wm-a">Astro</span>
                        <span className="wm-v">Verse</span>
                    </span>
                </span>
            </div>
        </div>
    );
}
