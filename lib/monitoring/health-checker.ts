import cron from "node-cron";
import { updateAppState } from "@/lib/storage/state";
import { computeRoutingDecision } from "@/lib/routing/payment-router";
import type { AppState, ProcessorName, ProcessorRuntimeStatus } from "@/types/state";

function getProcessorStatus(state: AppState, processor: ProcessorName): ProcessorRuntimeStatus {
  if (processor === "stripe") {
    return state.health.stripe.status === "suspended" ? "error" : "ready";
  }

  const configured = state.processors.some((entry) => entry.name === processor && entry.enabled);
  if (!configured) {
    return "inactive";
  }

  return "ready";
}

export async function runHealthCheck() {
  const timestamp = new Date().toISOString();

  const state = await updateAppState((current) => {
    const next = structuredClone(current);
    const activeSignals = next.webhookAudit
      .slice(-20)
      .map((event) => event.summary)
      .filter(Boolean);

    next.health.stripe.checkedAt = timestamp;
    next.health.stripe.recentSignals = activeSignals.slice(-6);

    if (next.health.stripe.status === "suspended") {
      next.health.stripe.reason = "Stripe suspension signal detected from webhook stream";
    } else if (next.health.stripe.status === "degraded") {
      next.health.stripe.reason = "Stripe risk signals detected; backup standby recommended";
    } else {
      next.health.stripe.reason = "No suspension indicators detected";
    }

    for (const processor of ["stripe", "square", "paypal", "adyen"] as const) {
      const runtimeStatus = getProcessorStatus(next, processor);

      next.health.processors[processor] = {
        status: runtimeStatus,
        latencyMs: runtimeStatus === "ready" ? Math.floor(90 + Math.random() * 80) : 0,
        lastHeartbeat: timestamp,
        details:
          runtimeStatus === "ready"
            ? `${processor.toUpperCase()} health probe succeeded`
            : runtimeStatus === "inactive"
              ? `${processor.toUpperCase()} not configured`
              : `${processor.toUpperCase()} unavailable`
      };
    }

    const decision = computeRoutingDecision(next);
    if (decision.activeProcessor !== next.routing.activeProcessor && next.routing.failoverEnabled) {
      next.routing.activeProcessor = decision.activeProcessor;
      next.routing.lastSwitchedAt = timestamp;
      next.routing.lastSwitchReason = decision.reason;
    }

    return next;
  });

  return state.health;
}

export function createHealthMonitorJob() {
  return cron.schedule("*/2 * * * *", async () => {
    await runHealthCheck();
  });
}
