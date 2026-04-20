import type Stripe from "stripe";
import { NextResponse } from "next/server";

import { runFailover, updateAccountHealth } from "@/lib/failover-engine";
import { inferStripeHealthFromEvent, verifyStripeWebhook } from "@/lib/processors/stripe";
import { routeEventToActiveProcessor } from "@/lib/webhook-manager";

export const runtime = "nodejs";

function parseStripeEvent(payload: string, signature: string | null): Stripe.Event {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (signature && webhookSecret) {
    return verifyStripeWebhook(payload, signature, webhookSecret);
  }

  return JSON.parse(payload) as Stripe.Event;
}

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const payload = await request.text();

  let event: Stripe.Event;

  try {
    event = parseStripeEvent(payload, signature);
  } catch {
    return NextResponse.json({ error: "Invalid Stripe webhook signature or payload" }, { status: 400 });
  }

  const signal = inferStripeHealthFromEvent(event);

  if (signal) {
    await updateAccountHealth(signal.status, signal.reason, "stripe_webhook");

    if (signal.status === "suspended") {
      await runFailover("stripe_suspension", signal.reason);
    }

    if (signal.status === "healthy") {
      await runFailover("stripe_recovery", signal.reason, "stripe");
    }

    if (signal.status === "degraded") {
      await runFailover("health_check", signal.reason);
    }
  }

  await routeEventToActiveProcessor(event.type, "Stripe webhook processed for routing continuity.");

  return NextResponse.json({
    received: true,
    eventType: event.type,
    healthSignal: signal
  });
}
