import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stripe Backup Processor | Zero-Downtime Payment Failover",
  description:
    "Stripe Backup Processor pre-configures Square and PayPal failover, monitors Stripe account health, and switches routing instantly when suspension risk appears.",
  keywords: [
    "stripe suspension backup",
    "payment processor failover",
    "stripe contingency plan",
    "square paypal backup routing"
  ],
  openGraph: {
    title: "Stripe Backup Processor",
    description:
      "Prevent revenue blackouts by pre-arming backup payment processors and auto-switching when Stripe health degrades.",
    type: "website",
    url: "https://stripe-backup-processor.com",
    siteName: "Stripe Backup Processor"
  },
  robots: {
    index: true,
    follow: true
  },
  alternates: {
    canonical: "/"
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className="min-h-screen bg-[#0d1117] text-slate-100 antialiased">{children}</body>
    </html>
  );
}
