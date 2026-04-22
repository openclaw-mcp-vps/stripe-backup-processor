import Stripe from "stripe";
import type { StripeHealthStatus } from "@/types/state";

const stripe = new Stripe("sk_test_placeholder");

const suspensionEventTypes = new Set([
  "account.application.deauthorized",
  "account.external_account.deleted",
  "account.updated"
]);

export function constructStripeEvent(payload: string, signature: string, secret: string) {
  return stripe.webhooks.constructEvent(payload, signature, secret);
}

export function classifyStripeEvent(event: Stripe.Event): {
  status: StripeHealthStatus;
  reason: string;
  signal: string;
} {
  if (event.type === "account.application.deauthorized") {
    return {
      status: "suspended",
      reason: "Stripe app authorization was removed",
      signal: "account.application.deauthorized"
    };
  }

  if (event.type === "account.updated") {
    const account = event.data.object as Stripe.Account;

    if (!account.charges_enabled || !account.payouts_enabled) {
      return {
        status: "suspended",
        reason: "Stripe account has charges or payouts disabled",
        signal: "account.updated:charges_or_payouts_disabled"
      };
    }

    const requirementsDue = account.requirements?.currently_due?.length ?? 0;
    if (requirementsDue > 0) {
      return {
        status: "degraded",
        reason: `Stripe has ${requirementsDue} open compliance requirement(s)`,
        signal: "account.updated:requirements_due"
      };
    }

    return {
      status: "healthy",
      reason: "Stripe account status is healthy",
      signal: "account.updated:healthy"
    };
  }

  if (event.type === "payment_intent.payment_failed") {
    return {
      status: "degraded",
      reason: "Elevated payment failures detected",
      signal: "payment_intent.payment_failed"
    };
  }

  return {
    status: "healthy",
    reason: "No suspension indicators in event",
    signal: event.type
  };
}

export function isSuspensionSignal(event: Stripe.Event) {
  if (!suspensionEventTypes.has(event.type)) {
    return false;
  }

  if (event.type === "account.updated") {
    const account = event.data.object as Stripe.Account;
    return !account.charges_enabled || !account.payouts_enabled;
  }

  return true;
}
