import type { BackupProcessorPublic, RoutingDecision, StripeHealthStatus } from "@/lib/types";

export function calculateRoutingDecision(
  stripeStatus: StripeHealthStatus,
  processors: BackupProcessorPublic[]
): RoutingDecision {
  const sortedReadyProcessors = [...processors]
    .filter((processor) => processor.status === "ready")
    .sort((a, b) => a.priority - b.priority);

  const fallback = sortedReadyProcessors[0]?.processor ?? null;

  if (stripeStatus === "healthy") {
    return {
      liveProcessor: "stripe",
      fallbackProcessor: fallback,
      instantFailoverReady: Boolean(fallback),
      reason: fallback
        ? "Stripe is healthy. Transactions stay on Stripe while failover processors remain armed."
        : "Stripe is healthy, but no backup processor is fully ready yet."
    };
  }

  if (stripeStatus === "degraded") {
    return {
      liveProcessor: fallback ?? "stripe",
      fallbackProcessor: fallback,
      instantFailoverReady: Boolean(fallback),
      reason: fallback
        ? "Stripe is degraded. Routing has shifted to the highest-priority ready backup processor."
        : "Stripe is degraded and no ready backup processor exists, so Stripe remains the only path."
    };
  }

  if (stripeStatus === "suspended") {
    return {
      liveProcessor: fallback ?? "manual",
      fallbackProcessor: fallback,
      instantFailoverReady: Boolean(fallback),
      reason: fallback
        ? "Stripe suspension detected. Traffic is now routed through your backup stack."
        : "Stripe suspension detected, but no backup processor is ready. Manual recovery is required."
    };
  }

  return {
    liveProcessor: "stripe",
    fallbackProcessor: fallback,
    instantFailoverReady: Boolean(fallback),
    reason: fallback
      ? "Stripe signal is unknown. Stripe remains primary while backup processors stay prepared."
      : "Stripe signal is unknown and backup readiness is incomplete."
  };
}

export function calculateContinuityScore(stripeStatus: StripeHealthStatus, processors: BackupProcessorPublic[]): number {
  const ready = processors.filter((processor) => processor.status === "ready").length;
  const degraded = processors.filter((processor) => processor.status === "degraded").length;

  let base = 45 + ready * 20 + degraded * 6;

  if (stripeStatus === "healthy") {
    base += 12;
  }

  if (stripeStatus === "degraded") {
    base -= 8;
  }

  if (stripeStatus === "suspended") {
    base -= ready > 0 ? 14 : 30;
  }

  return Math.max(5, Math.min(99, base));
}
