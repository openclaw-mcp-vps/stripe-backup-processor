import { NextResponse } from "next/server";
import { z } from "zod";

import { checkPayPalProcessorHealth } from "@/lib/processors/paypal";
import { checkSquareProcessorHealth } from "@/lib/processors/square";
import { checkStripeProcessorHealth } from "@/lib/processors/stripe";
import { readState, removeProcessor, upsertProcessor } from "@/lib/store";
import { processorTypes } from "@/types/processors";

const processorSchema = z.object({
  id: z.string().optional(),
  type: z.enum(processorTypes),
  name: z.string().min(2).max(80),
  priority: z.coerce.number().int().min(1).max(20),
  enabled: z.boolean().default(true),
  credentials: z.object({
    apiKey: z.string().optional(),
    accessToken: z.string().optional(),
    clientId: z.string().optional(),
    clientSecret: z.string().optional(),
    locationId: z.string().optional(),
    webhookSecret: z.string().optional()
  }),
  webhookUrl: z.string().optional()
});

async function evaluateProcessor(type: z.infer<typeof processorSchema>["type"], credentials: z.infer<typeof processorSchema>["credentials"]) {
  if (type === "stripe") return checkStripeProcessorHealth(credentials);
  if (type === "square") return checkSquareProcessorHealth(credentials);
  return checkPayPalProcessorHealth(credentials);
}

export async function GET() {
  const state = await readState();
  return NextResponse.json({
    processors: state.processors,
    activeProcessorId: state.activeProcessorId,
    accountHealth: state.accountHealth
  });
}

export async function POST(request: Request) {
  try {
    const payload = processorSchema.parse(await request.json());
    const health = await evaluateProcessor(payload.type, payload.credentials);

    const processor = await upsertProcessor({
      id: payload.id,
      type: payload.type,
      name: payload.name,
      priority: payload.priority,
      enabled: payload.enabled,
      status: health.status,
      credentials: payload.credentials,
      webhookUrl: payload.webhookUrl
    });

    return NextResponse.json({
      processor,
      health
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: "Invalid processor payload",
          details: error.flatten()
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ error: "Unable to save processor" }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json({ error: "Processor id is required" }, { status: 400 });
  }

  const removed = await removeProcessor(id);

  if (!removed) {
    return NextResponse.json({ error: "Processor not found" }, { status: 404 });
  }

  return NextResponse.json({ success: true });
}
