import { NextResponse } from "next/server";
import { z } from "zod";

import { getFailoverSnapshot, runFailover, updateAccountHealth } from "@/lib/failover-engine";
import { processorTypes } from "@/types/processors";

const requestSchema = z.object({
  action: z.enum(["manual_failover", "simulate_suspend", "simulate_recover", "health_ping"]),
  targetType: z.enum(processorTypes).optional(),
  reason: z.string().min(3).max(200).optional()
});

export async function GET() {
  const snapshot = await getFailoverSnapshot();
  return NextResponse.json(snapshot);
}

export async function POST(request: Request) {
  try {
    const payload = requestSchema.parse(await request.json());
    const reason = payload.reason ?? "Failover action executed by dashboard";

    if (payload.action === "simulate_suspend") {
      await updateAccountHealth("suspended", reason, "manual");
      await runFailover("stripe_suspension", reason, payload.targetType);
    }

    if (payload.action === "simulate_recover") {
      await updateAccountHealth("healthy", reason, "manual");
      await runFailover("stripe_recovery", reason, "stripe");
    }

    if (payload.action === "manual_failover") {
      await runFailover("manual", reason, payload.targetType);
    }

    if (payload.action === "health_ping") {
      await runFailover("health_check", reason, payload.targetType);
    }

    const snapshot = await getFailoverSnapshot();
    return NextResponse.json(snapshot);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Invalid failover action", details: error.flatten() }, { status: 400 });
    }

    return NextResponse.json({ error: "Failed to execute failover action" }, { status: 500 });
  }
}
