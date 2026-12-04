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

const cormorant = localFont({
  src: [{ path: "../fonts/CormorantGaramond.ttf", weight: "300 700", style: "normal" }],
  variable: "--font-cormorant",
  display: "swap",
  preload: false,
  fallback: ["Georgia", "serif"],
});

const SITE_TITLE = "آذین | مراقبت پوست، هر روز تازه.";
const SITE_DESCRIPTION =
  "آذین، خانهٔ مراقبت پوست و زیبایی: سرم، مرطوب‌کننده، ضدآفتاب، مراقبت مو و آرایش با فرمول‌های روشن، ساده و قابل تکرار.";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: SITE_TITLE,
    template: "%s | آذین",
  },
  description: SITE_DESCRIPTION,
  applicationName: "AZIN | آذین",
  authors: [{ name: "Amin", url: "https://t.me/Mozrd" }],
  creator: "Amin",
  keywords: ["آذین", "AZIN", "مراقبت پوست", "سرم", "ضدآفتاب", "آرایش", "skincare", "beauty"],
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  openGraph: {
    type: "website",
    locale: "fa_IR",
    siteName: "AZIN | آذین",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: "/og-azin.jpg", width: 1200, height: 630, alt: "آذین، مراقبت پوست هر روز تازه" }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ["/og-azin.jpg"],
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#C52E66",
  width: "device-width",
  initialScale: 1,
  colorScheme: "light",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl" className={`${vazirmatn.variable} ${cormorant.variable}`}>
      <body>{children}</body>
    </html>
  );
}
