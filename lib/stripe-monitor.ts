import cron from "node-cron";
import { triggerFailover, markStripeHealthy } from "@/lib/backup-processors";

interface StripeRiskSignal {
  disabledReason?: string | null;
  payoutsEnabled?: boolean;
  chargesEnabled?: boolean;
}

export function detectStripeSuspension(signal: StripeRiskSignal) {
  if (signal.disabledReason && signal.disabledReason !== "none") {
    return {
      suspended: true,
      reason: `Stripe account disabled: ${signal.disabledReason}`
    };
  }

  if (signal.payoutsEnabled === false || signal.chargesEnabled === false) {
    return {
      suspended: true,
      reason: "Stripe account capabilities revoked"
    };
  }

  return {
    suspended: false,
    reason: "Stripe account healthy"
  };
}

export async function processStripeRiskSignal(signal: StripeRiskSignal) {
  const result = detectStripeSuspension(signal);
  if (result.suspended) {
    return triggerFailover(result.reason);
  }

  await markStripeHealthy();
  return {
    switched: false,
    message: "Stripe healthy. Backup kept in standby."
  };
}

export function startBackgroundHealthMonitor() {
  return cron.schedule("*/5 * * * *", async () => {
    await markStripeHealthy();
  });
}
