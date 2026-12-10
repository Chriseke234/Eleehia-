import type { Metadata, Viewport } from "next";
import {
  JetBrains_Mono,
  Newsreader,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/shared/pwa-register";
import { CookieConsentBanner } from "@/components/shared/cookie-consent-banner";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans-ui",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-editorial",
  weight: ["400", "500", "600"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-clinical-mono",
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Eleehia — Access and understand your health",
    template: "%s | Eleehia",
  },
  description:
    "Unified, AI-powered healthcare ecosystem connecting patients, doctors, hospitals, laboratories, and pharmacies across Nigeria and beyond.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "Eleehia",
    statusBarStyle: "default",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#2E6B4E",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-dvh font-sans antialiased bg-[#FAFBF9] text-slate-900 selection:bg-emerald-100 selection:text-emerald-950">
        <PwaRegister />
        {children}
        <CookieConsentBanner />
      </body>
    </html>
  );
}
