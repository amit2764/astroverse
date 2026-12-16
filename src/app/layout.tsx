import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Newsreader, Nunito } from "next/font/google";
import { TelegramProvider } from "@/components/TelegramProvider";
import "./globals.css";

const newsreader = Newsreader({
  weight: ["400", "500"],
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const nunito = Nunito({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AstroVerse — Global Astrology & Tarot",
  description: "Editorial Western & Vedic astrology, tarot, and compatibility.",
};

export const viewport: Viewport = {
  themeColor: "#1f1712",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${newsreader.variable} ${nunito.variable}`}>
      <head>
        {/* The paper paints when the document arrives, not when the script
            lands: the background, the ink and the type stack are inlined so
            there is never a white frame before the app is ready. */}
        <style
          dangerouslySetInnerHTML={{
            __html: `html,body{margin:0;padding:0;min-height:100%;background-color:#f7f2e8;color:#241c15}body{background-image:radial-gradient(120% 70% at 50% 0%,#fdfaf3 0%,#f7f2e8 55%,#f2ebdd 100%);background-attachment:fixed;font-family:Nunito,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}#__next,.app-shell{min-height:100dvh}`,
          }}
        />
        {/* The theme is known before the first paint, so a dark reader never
            sees the paper frame flash first. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("astroverse.theme.v1");if(t==="dark"){document.documentElement.dataset.theme="dark";document.body.style.backgroundColor="#1f1712";document.body.style.backgroundImage="radial-gradient(120% 70% at 50% 0%,#38261c 0%,#261c16 52%,#1a1310 100%)";document.body.style.color="#c9b59e"}}catch(e){}`,
          }}
        />
      </head>
      <body className="bg-[var(--bg)] font-sans text-[var(--text)] antialiased selection:bg-[#5a3a1f]">
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />
        <TelegramProvider>{children}</TelegramProvider>
      </body>
    </html>
  );
}
