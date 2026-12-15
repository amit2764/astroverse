"use client";

/** The last resort: a failure in the root layout itself. */
export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: "#f7f2e8", color: "#241c15", fontFamily: "system-ui, sans-serif" }}>
        <main style={{ maxWidth: 460, margin: "0 auto", padding: "32px 20px" }}>
          <p style={{ fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase", color: "#6f6155" }}>
            AstroVerse
          </p>
          <h1 style={{ fontSize: 26, lineHeight: 1.2, margin: "8px 0 12px" }}>The app hit a problem.</h1>
          <p style={{ fontSize: 17, lineHeight: 1.6 }}>
            It could not start. Nothing was sent anywhere, and your birth details stay on this device.
          </p>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: "#6f6155" }}>
            {error?.message ? error.message.slice(0, 300) : "No detail was reported."}
          </p>
          <button
            type="button"
            onClick={reset}
            style={{ marginTop: 20, padding: "12px 18px", borderRadius: 999, border: 0, background: "#8a5a28", color: "#fffaf1", fontSize: 16 }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
