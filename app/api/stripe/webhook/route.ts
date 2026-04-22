import { NextResponse } from "next/server";
import { constructStripeEvent } from "@/lib/processors/stripe";
import { handleStripeWebhookEvent } from "@/lib/webhooks/processor-manager";

export async function POST(request: Request) {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");

  if (!webhookSecret) {
    return NextResponse.json(
      {
        error: "STRIPE_WEBHOOK_SECRET is not configured"
      },
      { status: 500 }
    );
  }

  if (!signature) {
    return NextResponse.json(
      {
        error: "Missing stripe-signature header"
      },
      { status: 400 }
    );
  }

  const payload = await request.text();

  try {
    const event = constructStripeEvent(payload, signature, webhookSecret);
    const result = await handleStripeWebhookEvent(event);

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Webhook verification failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
