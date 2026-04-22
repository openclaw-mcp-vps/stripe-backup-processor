import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { ACCESS_COOKIE_NAME, hasPaidAccess } from "@/lib/access-control";
import { listBackupProcessors } from "@/lib/backup-processors";
import { calculateContinuityScore, calculateRoutingDecision } from "@/lib/payment-router";
import { ensureStripeMonitorCronStarted, getStripeHealthSnapshot, listStripeHealthEvents } from "@/lib/stripe-monitor";
import type { HealthCheckResponse } from "@/lib/types";

export const runtime = "nodejs";

async function hasAccess() {
  const cookieStore = await cookies();
  const accessEmail = cookieStore.get(ACCESS_COOKIE_NAME)?.value;

  if (!accessEmail) {
    return false;
  }

  return hasPaidAccess(accessEmail);
}

export async function GET() {
  if (!(await hasAccess())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  ensureStripeMonitorCronStarted();

  const [stripe, events, processors] = await Promise.all([
    getStripeHealthSnapshot(),
    listStripeHealthEvents(40),
    listBackupProcessors()
  ]);

  const routing = calculateRoutingDecision(stripe.status, processors);
  const continuityScore = calculateContinuityScore(stripe.status, processors);

  const payload: HealthCheckResponse = {
    status: "ok",
    checkedAt: new Date().toISOString(),
    continuityScore,
    stripe,
    routing,
    processors: {
      total: processors.length,
      ready: processors.filter((processor) => processor.status === "ready").length,
      degraded: processors.filter((processor) => processor.status === "degraded").length,
      disabled: processors.filter((processor) => processor.status === "disabled").length
    },
    timeline: [...events]
      .reverse()
      .map((event) => ({
        time: new Date(event.detectedAt).toLocaleTimeString("en-US", {
          hour: "numeric",
          minute: "2-digit"
        }),
        score: event.score,
        label: event.status
      }))
  };

  return NextResponse.json(payload);
}
