import type { Metadata } from "next";
import { IBM_Plex_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"]
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"]
});

export const metadata: Metadata = {
  metadataBase: new URL("https://stripe-backup-processor.com"),
  title: "Stripe Backup Processor | Instant Failover to Square, PayPal, and Adyen",
  description:
    "Prevent revenue loss from Stripe suspensions with automated backup processor setup, webhook continuity, and instant payment routing failover.",
  keywords: [
    "Stripe suspension backup",
    "payment processor failover",
    "Square fallback",
    "PayPal fallback",
    "SaaS payment resilience",
    "fintech tools"
  ],
  openGraph: {
    title: "Stripe Backup Processor",
    description:
      "Pre-configure backup processors and switch payment routing instantly when Stripe account risk appears.",
    url: "https://stripe-backup-processor.com",
    siteName: "Stripe Backup Processor",
    type: "website"
  },
  twitter: {
    card: "summary_large_image",
    title: "Stripe Backup Processor",
    description:
      "Stripe suspensions can freeze revenue overnight. Route to a live backup processor in seconds."
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${spaceGrotesk.variable} ${ibmPlexMono.variable} font-[family-name:var(--font-space-grotesk)]`}>
        {children}
      </body>
    </html>
  );
}
