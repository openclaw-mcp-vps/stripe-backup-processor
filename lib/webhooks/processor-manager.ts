import { randomUUID } from "node:crypto";
import Stripe from "stripe";
import { classifyStripeEvent, isSuspensionSignal } from "@/lib/processors/stripe";
import { computeRoutingDecision } from "@/lib/routing/payment-router";
import { updateAppState } from "@/lib/storage/state";
import type { AppState, PurchaseRecord } from "@/types/state";

function upsertPurchaseRecord(state: AppState, email: string, session: Stripe.Checkout.Session) {
  const normalizedEmail = email.trim().toLowerCase();
  const current = state.purchases.find((record) => record.email === normalizedEmail);

  if (current) {
    const exists = current.sessions.some((entry) => entry.id === session.id);

    if (!exists) {
      current.sessions.push({
        id: session.id,
        amountTotal: session.amount_total ?? 0,
        currency: session.currency ?? "usd",
        completedAt: new Date((session.created ?? Math.floor(Date.now() / 1000)) * 1000).toISOString()
      });
    }

    current.updatedAt = new Date().toISOString();
    return;
  }

  const nextRecord: PurchaseRecord = {
    email: normalizedEmail,
    sessions: [
      {
        id: session.id,
        amountTotal: session.amount_total ?? 0,
        currency: session.currency ?? "usd",
        completedAt: new Date((session.created ?? Math.floor(Date.now() / 1000)) * 1000).toISOString()
      }
    ],
    updatedAt: new Date().toISOString()
  };

  state.purchases.push(nextRecord);
}

export async function handleStripeWebhookEvent(event: Stripe.Event) {
  const timestamp = new Date().toISOString();
  const classification = classifyStripeEvent(event);

  const updatedState = await updateAppState((state) => {
    const next = structuredClone(state);

    next.webhookAudit.push({
      id: randomUUID(),
      source: "stripe",
      eventType: event.type,
      recordedAt: timestamp,
      summary: classification.signal
    });
    next.webhookAudit = next.webhookAudit.slice(-100);

    next.health.stripe.status = classification.status;
    next.health.stripe.checkedAt = timestamp;
    next.health.stripe.reason = classification.reason;

    if (classification.signal) {
      next.health.stripe.recentSignals = [classification.signal, ...next.health.stripe.recentSignals]
        .filter(Boolean)
        .slice(0, 8);
    }

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      const email = session.customer_details?.email ?? session.customer_email;

      if (email) {
        upsertPurchaseRecord(next, email, session);
      }
    }

    const decision = computeRoutingDecision(next);
    const suspensionDetected = isSuspensionSignal(event);

    if ((suspensionDetected || decision.activeProcessor !== next.routing.activeProcessor) && next.routing.failoverEnabled) {
      next.routing.activeProcessor = decision.activeProcessor;
      next.routing.lastSwitchedAt = timestamp;
      next.routing.lastSwitchReason = decision.reason;
    }

    return next;
  });

  return {
    received: true,
    eventType: event.type,
    stripeStatus: updatedState.health.stripe.status,
    activeProcessor: updatedState.routing.activeProcessor
  };
}
