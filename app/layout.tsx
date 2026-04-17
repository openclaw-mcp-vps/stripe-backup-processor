import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"]
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"]
});

export const metadata: Metadata = {
  title: "Stripe Backup Processor | Zero Downtime Payment Failover",
  description:
    "Automatically activate Square, PayPal, and backup processors the moment Stripe account issues are detected.",
  metadataBase: new URL("https://stripe-backup-processor.example.com"),
  openGraph: {
    title: "Stripe Backup Processor",
    description:
      "Pre-configure payment failover so Stripe suspensions never stop checkout.",
    type: "website",
    url: "/",
    siteName: "Stripe Backup Processor"
  },
  twitter: {
    card: "summary_large_image",
    title: "Stripe Backup Processor",
    description:
      "Revenue continuity platform for businesses that depend on Stripe."
  }
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable}`}>{children}</body>
    </html>
  );
}
