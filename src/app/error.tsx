"use client";

/** Anything that throws while rendering lands here, with words on the screen
 *  instead of an empty tree. */
export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="app-shell">
      <div className="screen px-5">
        <p className="eyebrow">AstroVerse</p>
        <h1 className="serif mt-2 text-[26px] leading-[1.2]">The app hit a problem.</h1>
        <p className="mt-3 text-[17px] leading-[1.6] text-[var(--text-soft)]">
          Something failed while this screen was being drawn. Your birth details are still on this
          device and nothing was sent anywhere.
        </p>
        <p className="mt-3 text-[14px] leading-[1.6] text-[var(--muted)]">
          {error?.message ? error.message.slice(0, 300) : "No detail was reported."}
        </p>
        <button type="button" className="btn btn-primary mt-5" onClick={reset}>
          Try again
        </button>
      </div>
    </div>
  );
}
