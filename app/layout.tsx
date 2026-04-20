import type { Metadata } from "next";
import { Space_Grotesk, IBM_Plex_Mono } from "next/font/google";
import Script from "next/script";

import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600", "700"]
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "600"]
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "https://stripe-backup-processor.com"),
  title: {
    default: "Stripe Backup Processor",
    template: "%s | Stripe Backup Processor"
  },
  description:
    "Backup payment processor for Stripe account suspensions. Automatically switch to Square or PayPal and keep payment flow alive without manual firefighting.",
  keywords: [
    "Stripe suspension backup",
    "payment processor failover",
    "Square backup",
    "PayPal backup",
    "fintech reliability",
    "revenue continuity"
  ],
  openGraph: {
    title: "Stripe Backup Processor",
    description:
      "Automatically fail over from Stripe to pre-configured backup processors the moment account health degrades.",
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "Stripe Backup Processor"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Stripe Backup Processor",
    description:
      "Deploy instant payment failover for Stripe suspensions. Keep checkout online with Square and PayPal backups.",
    images: ["/opengraph-image"]
  },
  alternates: {
    canonical: "/"
  },
  robots: {
    index: true,
    follow: true
  }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark">
      <body className={`${spaceGrotesk.variable} ${plexMono.variable} bg-[#0d1117] text-[#f3f8ff] antialiased`}>
        <Script src="https://app.lemonsqueezy.com/js/lemon.js" strategy="afterInteractive" />
        {children}
      </body>
    </html>
  );
}
