import { NextResponse } from "next/server";
import { z } from "zod";
import {
  addBackupProcessor,
  listBackupProcessors,
  markStripeHealthy,
  triggerFailover
} from "@/lib/backup-processors";
import { ensureWebhookConfiguration } from "@/lib/webhook-manager";
import { routePayment } from "@/lib/payment-router";

const createSchema = z.object({
  name: z.string().min(2),
  type: z.enum(["square", "paypal", "adyen", "manual"]),
  priority: z.number().int().min(1).max(10)
});

const patchSchema = z.object({
  action: z.enum(["switch", "restore", "route-test"]),
  reason: z.string().optional()
});

export async function GET() {
  const state = await listBackupProcessors();
  return NextResponse.json(state);
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = createSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid payload", errors: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const processor = await addBackupProcessor({
    ...parsed.data,
    webhookConfigured: true
  });

  const webhook = await ensureWebhookConfiguration(processor.id);

  return NextResponse.json({ processor, webhook }, { status: 201 });
}

export async function PATCH(request: Request) {
  const body = await request.json();
  const parsed = patchSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid action" }, { status: 400 });
  }

  if (parsed.data.action === "switch") {
    const result = await triggerFailover(
      parsed.data.reason || "Manual backup switch requested"
    );
    return NextResponse.json(result);
  }

  if (parsed.data.action === "route-test") {
    const routed = await routePayment({
      amount: 100,
      currency: "USD",
      source: "stripe"
    });
    return NextResponse.json({ routed });
  }

  const restored = await markStripeHealthy();
  return NextResponse.json(restored);
}
