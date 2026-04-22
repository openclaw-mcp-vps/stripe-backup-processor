import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { ACCESS_COOKIE_NAME, hasPaidAccess } from "@/lib/access-control";
import {
  listBackupProcessors,
  removeBackupProcessor,
  updateBackupProcessorStatus,
  upsertBackupProcessor
} from "@/lib/backup-processors";
import { calculateRoutingDecision } from "@/lib/payment-router";
import { getStripeHealthSnapshot } from "@/lib/stripe-monitor";

export const runtime = "nodejs";

const processorSchema = z.object({
  id: z.string().optional(),
  processor: z.enum(["square", "paypal", "manual"]),
  displayName: z.string().min(3),
  priority: z.number().int().min(1).max(20),
  feePercent: z.number().min(0).max(20),
  webhookUrl: z.string().url(),
  apiKey: z.string().min(8),
  secret: z.string().min(8)
});

const patchSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["ready", "degraded", "disabled"])
});

const deleteSchema = z.object({
  id: z.string().min(1)
});

async function hasAccess() {
  const cookieStore = await cookies();
  const accessEmail = cookieStore.get(ACCESS_COOKIE_NAME)?.value;

  if (!accessEmail) {
    return false;
  }

  return hasPaidAccess(accessEmail);
}

async function buildResponse() {
  const processors = await listBackupProcessors();
  const stripe = await getStripeHealthSnapshot();

  return {
    processors,
    routing: calculateRoutingDecision(stripe.status, processors)
  };
}

export async function GET() {
  if (!(await hasAccess())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json(await buildResponse());
}

export async function POST(request: Request) {
  if (!(await hasAccess())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);

  const parsed = processorSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid processor configuration payload." }, { status: 400 });
  }

  await upsertBackupProcessor({
    id: parsed.data.id,
    processor: parsed.data.processor,
    displayName: parsed.data.displayName,
    priority: parsed.data.priority,
    feePercent: parsed.data.feePercent,
    webhookUrl: parsed.data.webhookUrl,
    credentials: {
      apiKey: parsed.data.apiKey,
      secret: parsed.data.secret
    }
  });

  const next = await buildResponse();

  return NextResponse.json({
    ...next,
    message: "Backup processor saved. Failover routing has been recalculated."
  });
}

export async function PATCH(request: Request) {
  if (!(await hasAccess())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid status payload." }, { status: 400 });
  }

  const updated = await updateBackupProcessorStatus(parsed.data.id, parsed.data.status);
  if (!updated) {
    return NextResponse.json({ message: "Processor not found." }, { status: 404 });
  }

  const next = await buildResponse();

  return NextResponse.json({
    ...next,
    message: `Processor status updated to ${parsed.data.status}.`
  });
}

export async function DELETE(request: Request) {
  if (!(await hasAccess())) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);

  const parsed = deleteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid delete payload." }, { status: 400 });
  }

  const removed = await removeBackupProcessor(parsed.data.id);

  if (!removed) {
    return NextResponse.json({ message: "Processor not found." }, { status: 404 });
  }

  const next = await buildResponse();

  return NextResponse.json({
    ...next,
    message: "Processor removed from failover routing."
  });
}
