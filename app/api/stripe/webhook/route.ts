import { NextResponse } from "next/server";

import { processStripeWebhookPayload } from "@/lib/webhook-manager";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    endpoint: "/api/stripe/webhook",
    message:
      "Send Stripe account and checkout events here. On checkout.session.completed, purchases are recorded for cookie-based access unlock."
  });
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("stripe-signature");

  try {
    const result = await processStripeWebhookPayload(rawBody, signature);

    return NextResponse.json({
      received: true,
      eventType: result.eventType,
      status: result.status,
      message: result.message,
      routing: result.routing
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid Stripe webhook payload.";

    return NextResponse.json(
      {
        received: false,
        message
      },
      { status: 400 }
    );
  }
}
