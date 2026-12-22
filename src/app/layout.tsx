import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Newsreader, Nunito } from "next/font/google";
import { TelegramProvider } from "@/components/TelegramProvider";
import "./globals.css";
import "./readings.css";

const newsreader = Newsreader({
  weight: ["400"],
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
  title: "AstroVerse: Global Astrology & Tarot",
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
        {/* Before the first paint: a device that already has a profile hides the
            prerendered birth form, so nobody who has set up sees it flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(document.cookie.indexOf("astroverse_profile=1")>-1||localStorage.getItem("astroverse.profile.v1")){document.documentElement.setAttribute("data-has-profile","1")}}catch(e){}`,
          }}
        />
      </head>
      <body className="bg-[var(--bg)] font-sans text-[var(--text)] antialiased selection:bg-[#5a3a1f]">
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="afterInteractive"
        />
        <TelegramProvider>{children}</TelegramProvider>
      </body>
    </html>
  );
}
