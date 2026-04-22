import Link from "next/link";
import { ArrowRight, Bolt, ShieldAlert, Wallet } from "lucide-react";
import { cookies } from "next/headers";

import { PurchaseUnlockForm } from "@/components/PurchaseUnlockForm";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ACCESS_COOKIE_NAME, hasPaidAccess } from "@/lib/access-control";

const faqItems = [
  {
    question: "How does failover activate when Stripe risk appears?",
    answer:
      "Stripe webhooks stream into the monitor every few seconds. If suspension or degraded account signals are detected, routing immediately shifts to your highest-priority ready backup processor."
  },
  {
    question: "Do I need to manually reconfigure checkout during an incident?",
    answer:
      "No. You pre-register backup processor credentials, webhook targets, and routing priority once. During an incident the router follows that plan automatically."
  },
  {
    question: "Who is this built for?",
    answer:
      "Founders and e-commerce operators processing more than $10K monthly through Stripe, especially marketplace, cross-border, and compliance-sensitive businesses."
  },
  {
    question: "What does the $19/mo include?",
    answer:
      "Continuous Stripe health checks, backup processor orchestration, route simulation, and operational dashboard access for your team."
  }
];

export default async function HomePage() {
  const cookieStore = await cookies();
  const accessEmail = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  const unlocked = accessEmail ? await hasPaidAccess(accessEmail) : false;

  return (
    <main className="pb-20">
      <section className="mx-auto max-w-6xl px-6 pt-10 sm:pt-14">
        <nav className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3 backdrop-blur">
          <p className="text-sm font-semibold tracking-wide text-slate-200">stripe-backup-processor</p>
          <div className="flex items-center gap-2">
            {unlocked ? (
              <Link href="/dashboard">
                <Button size="sm">Open Dashboard</Button>
              </Link>
            ) : null}
            <a
              href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
              className="inline-flex h-9 items-center rounded-md bg-emerald-500 px-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Buy for $19/mo
            </a>
          </div>
        </nav>
      </section>

      <section className="mx-auto grid max-w-6xl gap-8 px-6 pt-12 lg:grid-cols-[1.1fr_0.9fr] lg:pt-20">
        <div>
          <p className="mb-4 inline-flex items-center rounded-full border border-slate-700 bg-slate-900/80 px-3 py-1 text-xs uppercase tracking-widest text-slate-300">
            Fintech resilience for revenue teams
          </p>
          <h1 className="text-4xl font-semibold leading-tight text-white sm:text-5xl">
            Backup payment processors for the day Stripe says “account suspended.”
          </h1>
          <p className="mt-5 max-w-xl text-lg text-slate-300">
            Stripe suspensions can hit without warning and stall cash flow immediately. This platform pre-configures Square,
            PayPal, and manual fallback routes so your checkout stays alive while competitors go dark.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
              className="inline-flex h-11 items-center rounded-md bg-emerald-500 px-5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
            >
              Start Protection
              <ArrowRight className="ml-2 h-4 w-4" />
            </a>
            <Link href="/setup" className="inline-flex h-11 items-center rounded-md border border-slate-700 px-5 text-sm text-slate-200">
              View Setup Workflow
            </Link>
          </div>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Problem: suspension downtime burns revenue fast</CardTitle>
              <CardDescription>
                Founders often lose 48 to 96 hours rebuilding payment rails after a Stripe shutdown.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-slate-300">
              <p>Checkout failures spike immediately, recurring billing retries pile up, and customer trust erodes each hour.</p>
              <p>Most teams do not have verified backup webhooks, processor priorities, or routing rules prepared beforehand.</p>
            </CardContent>
          </Card>
          <PurchaseUnlockForm />
        </div>
      </section>

      <section className="mx-auto mt-14 grid max-w-6xl gap-4 px-6 md:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldAlert className="h-4 w-4 text-rose-300" />
              Risk Monitoring
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-300">
            Stripe account health events are tracked continuously so early warning signs trigger before revenue stops.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Bolt className="h-4 w-4 text-amber-300" />
              Instant Routing
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-300">
            Backup processor priorities are pre-ordered. Failover executes immediately with no on-call engineer required.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Wallet className="h-4 w-4 text-emerald-300" />
              Transaction Continuity
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-300">
            Existing checkout flows keep processing through alternate providers while Stripe access is under review.
          </CardContent>
        </Card>
      </section>

      <section className="mx-auto mt-16 max-w-6xl px-6">
        <Card className="border-emerald-500/30 bg-gradient-to-r from-emerald-500/8 via-slate-900/80 to-slate-900/80">
          <CardHeader>
            <CardTitle className="text-3xl">Pricing</CardTitle>
            <CardDescription className="text-slate-300">
              One plan for teams that cannot afford payment downtime.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-4xl font-semibold text-white">$19/month</p>
              <p className="mt-2 max-w-lg text-sm text-slate-300">
                Includes Stripe health monitoring, webhook orchestration, backup processor management, and automatic failover routing.
              </p>
            </div>
            <a
              href={process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK}
              className="inline-flex h-11 items-center rounded-md bg-emerald-500 px-6 text-sm font-semibold text-slate-950 hover:bg-emerald-400"
            >
              Buy via Stripe
            </a>
          </CardContent>
        </Card>
      </section>

      <section className="mx-auto mt-16 max-w-6xl px-6">
        <h2 className="text-2xl font-semibold text-white">FAQ</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {faqItems.map((item) => (
            <Card key={item.question}>
              <CardHeader>
                <CardTitle className="text-base">{item.question}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-slate-300">{item.answer}</CardContent>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
