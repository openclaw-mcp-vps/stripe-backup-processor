import { NextResponse } from "next/server";
import { z } from "zod";
import { manualSwitchDecision } from "@/lib/routing/payment-router";
import { updateAppState } from "@/lib/storage/state";

const switchSchema = z.object({
  processor: z.enum(["stripe", "square", "paypal", "adyen"]),
  reason: z.string().min(8).max(180)
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = switchSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid switch payload",
        details: parsed.error.flatten()
      },
      { status: 400 }
    );
  }

  const { processor, reason } = parsed.data;

  const state = await updateAppState((current) => {
    const next = structuredClone(current);
    const decision = manualSwitchDecision(next, processor);

    if (!decision.allowed) {
      return next;
    }

    next.routing.activeProcessor = processor;
    next.routing.lastSwitchedAt = new Date().toISOString();
    next.routing.lastSwitchReason = reason;

    return next;
  });

  const validation = manualSwitchDecision(state, processor);

  if (!validation.allowed) {
    return NextResponse.json(
      {
        error: validation.message
      },
      { status: 400 }
    );
  }

  return NextResponse.json({
    message: validation.message,
    routing: state.routing,
    health: state.health
  });
}
