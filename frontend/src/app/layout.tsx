import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "@/components/providers";
import { preconnect } from "react-dom";
import { Analytics } from "@vercel/analytics/next";
import { FunnelLanding } from "@/components/analytics/funnel-landing";
import { AudiencePopup } from "@/components/marketplace/audience-popup";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { BRAND } from "@/lib/brand";
import { API_URL } from "@/lib/api";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://3dverse.com";

// Brand fonts are self-hosted so the build never depends on Google Fonts. Files and OFL
// licences live in ./fonts; regenerate with scripts/fonts/build_fonts.py.

// Instrument Serif: the editorial voice, in upright and italic. Only the hero line, page and
// section titles and the quiet "by ..." lines. It has one weight, so the file is declared for
// 400-800 and a bold request renders the regular face instead of a smeared synthetic bold.
const instrumentSerif = localFont({
  src: [
    { path: "./fonts/InstrumentSerif-400.woff2", weight: "400 800", style: "normal" },
    { path: "./fonts/InstrumentSerif-400-italic.woff2", weight: "400 800", style: "italic" },
  ],
  variable: "--font-instrument-serif",
  display: "swap",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

// Hanken Grotesk: everything read or pressed (interface headings, navigation, buttons, product
// information and prices). Its figures are tabular by default.
const hanken = localFont({
  src: [{ path: "./fonts/HankenGrotesk-400-800.woff2", weight: "400 800", style: "normal" }],
  variable: "--font-hanken",
  display: "swap",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
});

// Neither new family has the rupee sign (U+20B9), and every price needs it. This is a
// one-glyph subset of Manrope that the browser falls back to for that character only.
const rupee = localFont({
  src: [{ path: "./fonts/Manrope-rupee.woff2", weight: "400 800", style: "normal" }],
  variable: "--font-rupee",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${BRAND.name} — ${BRAND.positioning}`,
    template: `%s | ${BRAND.name}`,
  },
  description: BRAND.oneLiner,
  keywords: [
    "3D printing",
    "marketplace",
    "3D models",
    "STL files",
    "print on demand",
    "3D design",
  ],
  openGraph: {
    type: "website",
    siteName: BRAND.name,
    title: `${BRAND.name} — ${BRAND.positioning}`,
    description: BRAND.oneLiner,
    url: SITE_URL,
  },
  twitter: {
    card: "summary_large_image",
    title: `${BRAND.name} — ${BRAND.positioning}`,
    description: BRAND.oneLiner,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Open the TCP/TLS connection to the API while the HTML is still parsing, so
  // the first data request (and product images) skip the handshake.
  try {
    preconnect(new URL(API_URL).origin);
  } catch {}
  return (
    <html lang="en" className={`${instrumentSerif.variable} ${hanken.variable} ${rupee.variable}`} suppressHydrationWarning>
      <body
        className="font-sans min-h-screen bg-background text-foreground flex flex-col antialiased"
      >
        <Providers>{children}</Providers>
        <FunnelLanding />
        <AudiencePopup />
        {/* Anonymous page views (cookie-free) and real-user speed scores, both free on Vercel Hobby.
            The scripts are served by Vercel from this same origin and are deferred, so they never block first paint. */}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
