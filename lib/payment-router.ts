import { listBackupProcessors } from "@/lib/backup-processors";

export interface PaymentRequest {
  amount: number;
  currency: string;
  source: "stripe" | "backup";
}

export async function routePayment(request: PaymentRequest) {
  const state = await listBackupProcessors();

  if (state.stripeHealthy && request.source === "stripe") {
    return {
      processor: "stripe",
      mode: "primary",
      reason: "Stripe healthy"
    };
  }

  const activeBackup = state.processors.find(
    (processor) => processor.id === state.activeProcessorId
  );

  if (activeBackup) {
    return {
      processor: activeBackup.type,
      mode: "backup",
      reason: state.lastSwitchReason || "Stripe suspended"
    };
  }

  return {
    processor: "manual",
    mode: "degraded",
    reason: "No active backup. Manual intervention required."
  };
}
