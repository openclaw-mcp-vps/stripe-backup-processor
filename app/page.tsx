import Link from "next/link";
import { ShieldAlert, Zap, Workflow, Wallet, ArrowRight } from "lucide-react";
import { AccessGate } from "@/components/AccessGate";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const problems = [
  "Stripe risk reviews or account freezes can disable charges instantly.",
  "Engineering teams burn days wiring backup processors under pressure.",
  "Checkout downtime destroys paid acquisition efficiency and retention."
];

const solutions = [
  {
    icon: Workflow,
    title: "Pre-wired backup stack",
    body: "Connect Square, PayPal, and additional processors in advance with webhook and payout mapping done for you."
  },
  {
    icon: ShieldAlert,
    title: "Suspension detection",
    body: "Monitor Stripe account signals and webhook events continuously to catch disables, payout holds, and risk flags."
  },
  {
    icon: Zap,
    title: "Instant failover",
    body: "Switch payment routing automatically within seconds so checkout sessions continue without manual action."
  },
  {
    icon: Wallet,
    title: "Continuity analytics",
    body: "Track routing state, backup processor health, and uptime metrics from one operational dashboard."
  }
];

const faqs = [
  {
    q: "How fast does failover happen when Stripe is suspended?",
    a: "The monitor reacts to Stripe account risk signals and webhook events in real time and switches to your top-priority healthy backup immediately."
  },
  {
    q: "Do I need to rewrite my checkout?",
    a: "No. Stripe Backup Processor runs as a routing layer and webhook manager. You keep your checkout and payment logic while we control processor selection."
  },
  {
    q: "Who is this best for?",
    a: "SaaS founders and e-commerce operators doing at least $10k monthly revenue through Stripe, especially in verticals with elevated risk."
  }
];

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-4 py-10 sm:px-8">
      <section className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-8 sm:p-12">
        <p className="mb-4 inline-block rounded-full border border-blue-500/40 bg-blue-500/10 px-3 py-1 text-xs uppercase tracking-wide text-blue-300">
          Fintech tools • $19/month
        </p>
        <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">
          Backup payment processor for Stripe account suspensions
        </h1>
        <p className="mt-6 max-w-3xl text-lg text-zinc-300">
          Keep revenue flowing when Stripe goes down. Pre-configure backup
          processors and switch payment routing automatically when suspensions hit.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link
            href="#pricing"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-400"
          >
            Protect Revenue Now
            <ArrowRight size={16} />
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex items-center rounded-lg border border-zinc-700 px-5 py-3 text-sm font-semibold text-zinc-100 transition hover:bg-zinc-800"
          >
            Open Dashboard
          </Link>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        {problems.map((problem) => (
          <Card key={problem}>
            <CardContent className="pt-6 text-sm text-zinc-300">{problem}</CardContent>
          </Card>
        ))}
      </section>

      <section>
        <h2 className="mb-6 text-2xl font-semibold">How the platform keeps checkout alive</h2>
        <div className="grid gap-5 md:grid-cols-2">
          {solutions.map((solution) => (
            <Card key={solution.title}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <solution.icon size={18} />
                  {solution.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-zinc-300">{solution.body}</CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section id="pricing" className="space-y-4">
        <Card className="border-green-500/30 bg-green-500/5">
          <CardHeader>
            <CardTitle>Simple Pricing</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-3xl font-bold">$19/month</p>
            <p className="text-sm text-zinc-300">
              Includes Stripe health monitoring, multi-processor setup, webhook
              orchestration, automatic failover, and continuity dashboard.
            </p>
          </CardContent>
        </Card>
        <AccessGate />
      </section>

      <section>
        <h2 className="mb-5 text-2xl font-semibold">FAQ</h2>
        <div className="space-y-4">
          {faqs.map((item) => (
            <Card key={item.q}>
              <CardHeader>
                <CardTitle className="text-base">{item.q}</CardTitle>
              </CardHeader>
              <CardContent className="text-sm text-zinc-300">{item.a}</CardContent>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
