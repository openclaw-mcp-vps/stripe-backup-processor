import Stripe from "stripe";

import type { AccountHealth, ProcessorCredentials, ProcessorHealthCheck } from "@/types/processors";

export interface StripeHealthSignal {
  status: AccountHealth;
  reason: string;
}

export function createStripeClient() {
  const apiKey = process.env.STRIPE_SECRET_KEY;
  if (!apiKey) return null;

  return new Stripe(apiKey, {
    apiVersion: "2025-08-27.basil"
  });
}

export function verifyStripeWebhook(payload: string, signature: string, secret: string) {
  const client = createStripeClient();
  if (!client) {
    throw new Error("STRIPE_SECRET_KEY is missing; cannot verify stripe signature.");
  }

  return client.webhooks.constructEvent(payload, signature, secret);
}

export function inferStripeHealthFromEvent(event: Stripe.Event): StripeHealthSignal | null {
  if (event.type === "account.application.deauthorized") {
    return {
      status: "suspended",
      reason: "Stripe application authorization was revoked."
    };
  }

  if (event.type === "account.updated") {
    const account = event.data.object as Stripe.Account;
    if (!account.charges_enabled || !account.payouts_enabled) {
      return {
        status: "suspended",
        reason: "Stripe account has charges or payouts disabled."
      };
    }

    return {
      status: "healthy",
      reason: "Stripe account update indicates charges and payouts are enabled."
    };
  }

  if (event.type === "capability.updated") {
    const capability = event.data.object as Stripe.Capability;
    if (capability.status !== "active") {
      return {
        status: "degraded",
        reason: `Stripe capability ${capability.id} moved to ${capability.status}.`
      };
    }
  }

  if (event.type === "payment_intent.payment_failed") {
    return {
      status: "degraded",
      reason: "Spike in payment failures detected on Stripe."
    };
  }

  return null;
}

export async function checkStripeProcessorHealth(credentials: ProcessorCredentials): Promise<ProcessorHealthCheck> {
  if (!credentials.apiKey && !process.env.STRIPE_SECRET_KEY) {
    return {
      status: "unconfigured",
      details: "Missing Stripe API key"
    };
  }

  return {
    status: "online",
    details: "Stripe credentials are configured"
  };
}
