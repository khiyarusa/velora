import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const vazirmatn = localFont({
  src: [
    { path: "../fonts/Vazirmatn-Light.ttf", weight: "300", style: "normal" },
    { path: "../fonts/Vazirmatn-Regular.ttf", weight: "400", style: "normal" },
    { path: "../fonts/Vazirmatn-Medium.ttf", weight: "500", style: "normal" },
    { path: "../fonts/Vazirmatn-SemiBold.ttf", weight: "600", style: "normal" },
  ],
  variable: "--font-vazirmatn",
  display: "swap",
  preload: true,
  fallback: ["Tahoma", "sans-serif"],
});

const naskh = localFont({
  src: [{ path: "../fonts/NotoNaskhArabic.ttf", weight: "400 700", style: "normal" }],
  variable: "--font-naskh",
  display: "swap",
  preload: false,
  fallback: ["Tahoma", "serif"],
});

const cormorant = localFont({
  src: [{ path: "../fonts/CormorantGaramond.ttf", weight: "300 700", style: "normal" }],
  variable: "--font-cormorant",
  display: "swap",
  preload: false,
  fallback: ["Georgia", "serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "VELORA | زیبایی، امضای توست.",
    template: "%s | VELORA",
  },
  description:
    "ولورا، خانهٔ مراقبت پوست و زیبایی: سرم، مرطوب‌کننده، ضدآفتاب، مراقبت مو و آرایش با فرمول‌های شفاف و ساده.",
  applicationName: "VELORA",
  authors: [{ name: "Amin", url: "https://t.me/Mozrd" }],
  creator: "Amin",
  keywords: ["ولورا", "مراقبت پوست", "سرم", "ضدآفتاب", "آرایش", "VELORA", "skincare"],
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "VELORA",
    title: "VELORA | زیبایی، امضای توست.",
    description: "مراقبتی ساده و شفاف برای پوست، مو و بدن.",
  },
  twitter: {
    card: "summary_large_image",
    title: "VELORA | زیبایی، امضای توست.",
    description: "مراقبتی ساده و شفاف برای پوست، مو و بدن.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f4ede3",
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} ${naskh.variable} ${cormorant.variable}`}>
      <body>{children}</body>
    </html>
  );
}
