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
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "AstroVerse — Global Astrology & Tarot",
  description: "Editorial Western & Vedic astrology, tarot, and compatibility.",
};

export const viewport: Viewport = {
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
      <body className="bg-[#f7f3f8] font-sans text-[#362d44] antialiased selection:bg-[#dfd4e5]">
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />
        <TelegramProvider>{children}</TelegramProvider>
      </body>
    </html>
  );
}
