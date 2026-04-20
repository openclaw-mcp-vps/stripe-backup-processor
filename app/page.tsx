import { AlertOctagon, ArrowRight, BadgeCheck, ShieldCheck, Zap } from "lucide-react";

import { AccessGate } from "@/components/AccessGate";
import { LemonCheckout } from "@/components/LemonCheckout";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { buildLemonCheckoutUrl } from "@/lib/lemon";

const faq = [
  {
    question: "How does automatic failover trigger when Stripe suspends?",
    answer:
      "Stripe webhook events are monitored continuously. If charges or payouts are disabled, the failover engine instantly switches your active processor to the highest-priority healthy backup and logs the transition."
  },
  {
    question: "Which backup processors are supported?",
    answer:
      "Out of the box, you can configure Square and PayPal. You can also stack multiple backup accounts and set deterministic priority order for routing."
  },
  {
    question: "Do I need to manually switch back after Stripe is restored?",
    answer:
      "No. Recovery events trigger an automatic route-back to Stripe primary if your account health returns to healthy and Stripe remains enabled in your dashboard."
  },
  {
    question: "How is access controlled after checkout?",
    answer:
      "Lemon Squeezy purchase webhooks mark your billing email as paid. You unlock the dashboard once, then a secure httpOnly cookie keeps access active across sessions."
  }
];

export default function HomePage() {
  const checkoutUrl = buildLemonCheckoutUrl();

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-20 px-6 pb-20 pt-8 sm:px-10 lg:px-12">
      <section className="rounded-2xl border border-[#273445] bg-[#101924]/90 p-8 shadow-[0_0_80px_rgba(20,84,106,0.25)] sm:p-12">
        <Badge className="mb-5 w-fit" variant="warning">
          Fintech Tools · Revenue Guardrail
        </Badge>
        <h1 className="max-w-4xl text-4xl font-bold leading-tight text-[#f8fbff] sm:text-5xl lg:text-6xl">
          Backup payment processor for Stripe account suspensions.
        </h1>
        <p className="mt-6 max-w-3xl text-lg text-[#b7c7d8] sm:text-xl">
          Stripe suspensions can cut off revenue overnight. Stripe Backup Processor pre-configures Square and PayPal failover so checkout stays live the moment Stripe risk events hit.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4 text-sm text-[#9eb1c3]">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#2d3f53] px-3 py-1">
            <ShieldCheck className="h-4 w-4 text-[#88edc3]" />
            Instant Processor Switching
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#2d3f53] px-3 py-1">
            <Zap className="h-4 w-4 text-[#ffd166]" />
            Webhook Continuity Routing
          </span>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#2d3f53] px-3 py-1">
            <BadgeCheck className="h-4 w-4 text-[#9cd2ff]" />
            Built for $10K+/mo Stripe Businesses
          </span>
        </div>
        <div className="mt-9 flex flex-col gap-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <LemonCheckout checkoutUrl={checkoutUrl} />
            <a
              href="#pricing"
              className="inline-flex items-center gap-2 text-sm font-medium text-[#b7c7d8] transition hover:text-[#f3f8ff]"
            >
              See what&apos;s included <ArrowRight className="h-4 w-4" />
            </a>
          </div>
          <AccessGate />
        </div>
      </section>

      <section id="problem" className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-xl">
              <AlertOctagon className="h-5 w-5 text-[#ff9f9f]" />
              The Problem
            </CardTitle>
            <CardDescription>Stripe suspensions often arrive with no lead time and no replacement rails in place.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-[#b7c7d8]">
            <p>Teams lose checkout instantly, then scramble through days of onboarding, KYC, and webhook rewiring.</p>
            <p>Every hour down means failed renewals, abandoned carts, and expensive support cleanup.</p>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-xl">What Stripe Backup Processor handles automatically</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-[#2c3d50] bg-[#0d141d] p-4">
              <h3 className="font-semibold text-[#f3f8ff]">Pre-configured backup processors</h3>
              <p className="mt-2 text-sm text-[#9eb1c3]">Connect Square and PayPal ahead of time so there is no onboarding scramble during incidents.</p>
            </div>
            <div className="rounded-lg border border-[#2c3d50] bg-[#0d141d] p-4">
              <h3 className="font-semibold text-[#f3f8ff]">Real-time health monitoring</h3>
              <p className="mt-2 text-sm text-[#9eb1c3]">Stripe webhooks are evaluated for suspension signals and routed into a deterministic failover engine.</p>
            </div>
            <div className="rounded-lg border border-[#2c3d50] bg-[#0d141d] p-4">
              <h3 className="font-semibold text-[#f3f8ff]">Automatic payment routing</h3>
              <p className="mt-2 text-sm text-[#9eb1c3]">When Stripe is unhealthy, active processor changes instantly and payment events keep flowing to your backup stack.</p>
            </div>
            <div className="rounded-lg border border-[#2c3d50] bg-[#0d141d] p-4">
              <h3 className="font-semibold text-[#f3f8ff]">Operator visibility</h3>
              <p className="mt-2 text-sm text-[#9eb1c3]">Live dashboard shows processor status, failover history, and routing logs for audit and incident response.</p>
            </div>
          </CardContent>
        </Card>
      </section>

      <section id="pricing" className="grid gap-6 lg:grid-cols-2">
        <Card className="border-[#3a4e62] bg-[#121d2a]">
          <CardHeader>
            <CardTitle className="text-2xl">Simple pricing for continuity</CardTitle>
            <CardDescription>One plan for SaaS and ecommerce teams that cannot afford processor downtime.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-4xl font-bold text-[#f8fbff]">
              $19<span className="text-xl font-medium text-[#9eb1c3]">/month</span>
            </p>
            <ul className="space-y-2 text-sm text-[#b7c7d8]">
              <li>Stripe suspension monitoring via secure webhook ingestion</li>
              <li>Square + PayPal backup processor configuration with priority control</li>
              <li>Automatic failover and Stripe recovery routing</li>
              <li>Dashboard access for your team with cookie-based purchase gate</li>
            </ul>
            <LemonCheckout checkoutUrl={checkoutUrl} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Best fit customers</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-[#b7c7d8]">
            <p>SaaS founders and ecommerce operators doing at least $10K monthly volume through Stripe.</p>
            <p>Especially useful for marketplaces, international payment flows, and crypto-adjacent businesses with elevated account review risk.</p>
            <p>
              Teams use this as a revenue insurance layer: configure backups once, then rely on automatic routing when risk events happen.
            </p>
          </CardContent>
        </Card>
      </section>

      <section id="faq" className="space-y-5">
        <h2 className="text-3xl font-bold text-[#f8fbff]">FAQ</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {faq.map((item) => (
            <Card key={item.question}>
              <CardHeader>
                <CardTitle className="text-lg">{item.question}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-[#b7c7d8]">{item.answer}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
