import Link from "next/link";
import { ArrowRight, Bolt, Clock3, ShieldAlert, SwitchCamera, Wallet } from "lucide-react";
import { PurchaseUnlock } from "@/components/PurchaseUnlock";

const faqItems = [
  {
    question: "How fast does failover happen after a Stripe suspension?",
    answer:
      "The system marks Stripe as suspended as soon as a suspension signal arrives via webhook or health-check failure threshold, then reroutes checkout traffic to your highest-priority healthy backup processor in under one minute."
  },
  {
    question: "Can I choose which processor gets traffic first?",
    answer:
      "Yes. You can rank Square, PayPal, and Adyen in fallback order and switch manually at any time from the dashboard."
  },
  {
    question: "What happens to webhook events during failover?",
    answer:
      "Webhook continuity is preserved by normalizing processor events into a shared transaction feed, so downstream fulfillment and analytics keep running."
  },
  {
    question: "Who gets the most value from this tool?",
    answer:
      "SaaS founders and ecommerce teams processing at least $10k/month through Stripe, especially in elevated-risk verticals where account reviews are more frequent."
  }
];

export default function LandingPage() {
  const paymentLink = process.env.NEXT_PUBLIC_STRIPE_PAYMENT_LINK;

  return (
    <main className="mx-auto max-w-6xl px-6 pb-24 pt-10 md:px-10 lg:px-12">
      <header className="mb-14 flex flex-col gap-6 rounded-3xl border border-[#263040] bg-gradient-to-br from-[#111827] via-[#101925] to-[#0d1117] p-8 md:p-12">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#2f3f57] bg-[#0e1724] px-3 py-1 text-xs tracking-wide text-[#9fb0c3]">
          <ShieldAlert className="h-3.5 w-3.5 text-[#ff6b6b]" />
          Backup payment processor for Stripe account suspensions
        </div>
        <h1 className="max-w-4xl text-4xl font-semibold leading-tight md:text-6xl">
          Keep revenue online when Stripe goes down.
        </h1>
        <p className="max-w-3xl text-lg leading-relaxed text-[#9fb0c3] md:text-xl">
          Stripe Backup Processor pre-configures Square, PayPal, and Adyen before you need them.
          When suspension risk appears, routing switches automatically so customers keep paying and your
          business avoids checkout downtime.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <a
            href={paymentLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#00c2a8] px-5 py-3 text-base font-semibold text-[#052d27] transition hover:bg-[#18d6bd]"
          >
            Start Protection for $19/mo
            <ArrowRight className="h-4 w-4" />
          </a>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center rounded-xl border border-[#334155] bg-[#0d1117] px-5 py-3 text-base font-medium text-[#d7e1ec] transition hover:border-[#4a5f7d]"
          >
            Open Dashboard
          </Link>
        </div>
        <p className="text-sm text-[#7f8ea3]">
          Hosted checkout powered by Stripe Payment Links. No sales call required.
        </p>
      </header>

      <section className="mb-14 grid gap-5 md:grid-cols-3">
        <article className="rounded-2xl border border-[#263040] bg-[#111827]/70 p-6">
          <Clock3 className="mb-3 h-5 w-5 text-[#00c2a8]" />
          <h2 className="mb-2 text-lg font-semibold">Problem: suspensions are instant</h2>
          <p className="text-sm leading-relaxed text-[#9fb0c3]">
            Teams often lose 24-72 hours rebuilding payment rails during Stripe account reviews. In that gap,
            trial upgrades, renewals, and checkout conversions drop to zero.
          </p>
        </article>
        <article className="rounded-2xl border border-[#263040] bg-[#111827]/70 p-6">
          <SwitchCamera className="mb-3 h-5 w-5 text-[#00c2a8]" />
          <h2 className="mb-2 text-lg font-semibold">Solution: pre-wired failover</h2>
          <p className="text-sm leading-relaxed text-[#9fb0c3]">
            We keep backup processors connected, webhook endpoints primed, and routing rules ready so failover
            is policy-driven rather than emergency engineering.
          </p>
        </article>
        <article className="rounded-2xl border border-[#263040] bg-[#111827]/70 p-6">
          <Wallet className="mb-3 h-5 w-5 text-[#00c2a8]" />
          <h2 className="mb-2 text-lg font-semibold">Outcome: transaction continuity</h2>
          <p className="text-sm leading-relaxed text-[#9fb0c3]">
            Your checkout stays live, webhooks keep flowing, and subscriptions continue collecting while Stripe
            account status is resolved.
          </p>
        </article>
      </section>

      <section className="mb-14 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-[#263040] bg-[#111827]/70 p-6 md:p-8">
          <h3 className="mb-2 text-2xl font-semibold">What you get at $19/mo</h3>
          <p className="mb-6 text-sm leading-relaxed text-[#9fb0c3]">
            Built for SaaS and ecommerce teams processing $10k+ monthly through Stripe, especially in
            marketplace, international, and risk-sensitive categories.
          </p>
          <ul className="space-y-3 text-sm text-[#c9d4e2]">
            <li className="flex items-start gap-2">
              <Bolt className="mt-0.5 h-4 w-4 text-[#00c2a8]" />
              Automatic Stripe health monitoring with suspension signal detection
            </li>
            <li className="flex items-start gap-2">
              <Bolt className="mt-0.5 h-4 w-4 text-[#00c2a8]" />
              Backup setup for Square, PayPal, and Adyen with routing priority controls
            </li>
            <li className="flex items-start gap-2">
              <Bolt className="mt-0.5 h-4 w-4 text-[#00c2a8]" />
              Processor switch API for instant failover and manual override
            </li>
            <li className="flex items-start gap-2">
              <Bolt className="mt-0.5 h-4 w-4 text-[#00c2a8]" />
              Unified transaction event stream to protect downstream systems
            </li>
          </ul>
        </div>
        <PurchaseUnlock />
      </section>

      <section className="rounded-2xl border border-[#263040] bg-[#111827]/70 p-6 md:p-8">
        <h3 className="mb-5 text-2xl font-semibold">FAQ</h3>
        <div className="space-y-4">
          {faqItems.map((item) => (
            <article key={item.question} className="rounded-xl border border-[#2c3647] bg-[#0f1622] p-4">
              <h4 className="mb-2 text-base font-semibold">{item.question}</h4>
              <p className="text-sm leading-relaxed text-[#9fb0c3]">{item.answer}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
