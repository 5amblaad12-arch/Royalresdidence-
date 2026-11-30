import type { Metadata, Viewport } from "next";
import { siteUrl } from "@/lib/site";
import type { ReactNode } from "react";
import { Fraunces, Inter, Cairo } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const serif = Fraunces({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-serif", display: "swap" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const arabic = Cairo({ subsets: ["arabic", "latin"], variable: "--font-ar", display: "swap" });

const site = siteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "The Royal Nile Residence — Nile-view apartment in Aswan | Book direct", template: "%s · The Royal Nile Residence, Aswan" },
  description: "Private 3-bedroom Nile-view apartment in Aswan for up to 6 guests. Book direct with no fees, pay a small deposit, and add feluccas, Philae and Abu Simbel at local prices.",
  applicationName: "The Royal Nile Residence",
  openGraph: { type: "website", siteName: "The Royal Nile Residence", locale: "en_GB", images: [{ url: "/brand/og.jpg", width: 1200, height: 630, alt: "Nile-view apartment in Aswan" }] },
  twitter: { card: "summary_large_image", images: ["/brand/og.jpg"] },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION || undefined, other: process.env.BING_SITE_VERIFICATION ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION } : undefined },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#3C161A", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const ar = ((await headers()).get("x-path") ?? "").startsWith("/ar");
  return (
    <html lang={ar ? "ar" : "en"} dir={ar ? "rtl" : "ltr"} className={`${serif.variable} ${sans.variable} ${arabic.variable}`}>
      <body>{children}</body>
    </html>
  );
}
