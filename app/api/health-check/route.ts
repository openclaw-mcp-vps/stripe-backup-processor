import { NextResponse } from "next/server";
import { listBackupProcessors } from "@/lib/backup-processors";

export async function GET() {
  const state = await listBackupProcessors();

  const uptimeScore = state.stripeHealthy
    ? 99.99
    : state.activeProcessorId
      ? 98.7
      : 92.1;

  return NextResponse.json({
    status: state.stripeHealthy || state.activeProcessorId ? "ok" : "degraded",
    stripeHealthy: state.stripeHealthy,
    activeProcessorId: state.activeProcessorId,
    lastSwitchReason: state.lastSwitchReason,
    lastSwitchAt: state.lastSwitchAt,
    uptimeScore
  });
}
