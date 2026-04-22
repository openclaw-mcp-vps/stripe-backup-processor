import Stripe from "stripe";

import { registerPurchase } from "@/lib/access-control";
import { listBackupProcessors } from "@/lib/backup-processors";
import { calculateRoutingDecision } from "@/lib/payment-router";
import { recordStripeHealthEvent } from "@/lib/stripe-monitor";
import type { StripeHealthStatus } from "@/lib/types";

function getStripeClient() {
  const secretKey = process.env.STRIPE_SECRET_KEY ?? "sk_test_backup_processor_local";
  return new Stripe(secretKey);
}

function parseStripeWebhookEvent(rawBody: string, signature: string | null): Stripe.Event {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (webhookSecret && signature) {
    const stripe = getStripeClient();
    return stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  }

  return JSON.parse(rawBody) as Stripe.Event;
}

function eventStatusFromStripeEvent(event: Stripe.Event): StripeHealthStatus {
  if (event.type === "account.application.deauthorized") {
    return "suspended";
  }

  if (event.type === "account.updated") {
    const account = event.data.object as Stripe.Account;

    if (!account.charges_enabled || !account.payouts_enabled) {
      return "degraded";
    }

    return "healthy";
  }

  if (event.type === "charge.failed" || event.type === "payment_intent.payment_failed") {
    return "degraded";
  }

  if (event.type === "payment_intent.succeeded" || event.type === "charge.succeeded") {
    return "healthy";
  }

  return "unknown";
}

export async function processStripeWebhookPayload(rawBody: string, signature: string | null) {
  const event = parseStripeWebhookEvent(rawBody, signature);
  let message = `Processed Stripe event ${event.type}.`;

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;
    const email = session.customer_details?.email ?? session.customer_email ?? null;

    if (email) {
      await registerPurchase({
        email,
        sessionId: session.id,
        customerId: typeof session.customer === "string" ? session.customer : null,
        source: "stripe_payment_link",
        purchasedAt: new Date().toISOString()
      });

      message = `Checkout completed for ${email}; access can now be unlocked via cookie grant.`;
    } else {
      message = "Checkout completed without a customer email; purchase record was not created.";
    }
  }

  const status = eventStatusFromStripeEvent(event);

  if (status !== "unknown") {
    await recordStripeHealthEvent({
      status,
      source: "stripe_webhook",
      message
    });
  }

  const processors = await listBackupProcessors();
  const routing = calculateRoutingDecision(status === "unknown" ? "healthy" : status, processors);

  return {
    eventType: event.type,
    status,
    message,
    routing
  };
}
