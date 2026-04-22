import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowLeftRight, LifeBuoy, ShieldCheck } from "lucide-react";

import { HealthMonitor } from "@/components/HealthMonitor";
import { ProcessorCard } from "@/components/ProcessorCard";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ACCESS_COOKIE_NAME, hasPaidAccess } from "@/lib/access-control";
import { listBackupProcessors } from "@/lib/backup-processors";
import { calculateContinuityScore, calculateRoutingDecision } from "@/lib/payment-router";
import { getStripeHealthSnapshot } from "@/lib/stripe-monitor";
import { formatUtcDate } from "@/lib/utils";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const accessEmail = cookieStore.get(ACCESS_COOKIE_NAME)?.value;

  if (!accessEmail || !(await hasPaidAccess(accessEmail))) {
    redirect("/");
  }

  const processors = await listBackupProcessors();
  const stripe = await getStripeHealthSnapshot();
  const routing = calculateRoutingDecision(stripe.status, processors);
  const continuityScore = calculateContinuityScore(stripe.status, processors);

  const readyCount = processors.filter((processor) => processor.status === "ready").length;

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-slate-500">protected operations dashboard</p>
          <h1 className="mt-2 text-3xl font-semibold text-white">Payment Continuity Control Room</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            Watch Stripe health in real time and confirm your backup processors can absorb payment traffic immediately.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/setup"
            className="inline-flex h-10 items-center rounded-md border border-slate-700 px-4 text-sm font-medium text-slate-200"
          >
            Configure Processors
          </Link>
          <Link href="/" className="inline-flex h-10 items-center rounded-md bg-slate-800 px-4 text-sm font-medium text-slate-100">
            Home
          </Link>
        </div>
      </div>

      <section className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Continuity score</CardDescription>
            <CardTitle className="text-3xl text-emerald-300">{continuityScore}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Ready backups</CardDescription>
            <CardTitle className="text-3xl">{readyCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Live processor</CardDescription>
            <CardTitle className="text-2xl uppercase">{routing.liveProcessor}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Last Stripe signal</CardDescription>
            <CardTitle className="text-base">{formatUtcDate(stripe.lastEventAt)}</CardTitle>
          </CardHeader>
        </Card>
      </section>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <ArrowLeftRight className="h-4 w-4 text-emerald-300" />
            Active Routing Decision
          </CardTitle>
          <CardDescription>{routing.reason}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-center gap-3">
          <Badge variant={routing.liveProcessor === "stripe" ? "default" : "success"}>Live: {routing.liveProcessor}</Badge>
          {routing.fallbackProcessor ? <Badge variant="warning">Fallback: {routing.fallbackProcessor}</Badge> : null}
          <Badge variant={routing.instantFailoverReady ? "success" : "danger"}>
            {routing.instantFailoverReady ? "Instant failover ready" : "Failover not ready"}
          </Badge>
        </CardContent>
      </Card>

      <HealthMonitor />

      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-white">Configured Backup Processors</h2>
          <p className="text-xs text-slate-500">Sorted by routing priority</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {processors.map((processor) => (
            <ProcessorCard key={processor.id} processor={processor} />
          ))}
        </div>
      </section>

      <Card className="border-amber-500/30 bg-amber-500/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-amber-200">
            <AlertTriangle className="h-4 w-4" />
            Incident playbook reminder
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm text-amber-100/90">
          <p className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" />
            Confirm each backup processor has a production webhook endpoint and valid credentials.
          </p>
          <p className="flex items-center gap-2">
            <LifeBuoy className="h-4 w-4" />
            Keep your customer support macro ready so billing questions are addressed during failover windows.
          </p>
        </CardContent>
      </Card>
    </main>
  );
}
