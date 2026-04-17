import { headers } from "next/headers";
import { NextResponse } from "next/server";
import Stripe from "stripe";
import { processStripeRiskSignal } from "@/lib/stripe-monitor";

export async function POST(request: Request) {
  const body = await request.text();
  const signature = (await headers()).get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;

  let event: Stripe.Event;

  if (secret && signature) {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      return NextResponse.json(
        { message: "STRIPE_SECRET_KEY is required when webhook verification is enabled" },
        { status: 500 }
      );
    }

    try {
      const stripe = new Stripe(stripeKey, {
        apiVersion: "2025-08-27.basil"
      });
      event = stripe.webhooks.constructEvent(body, signature, secret);
    } catch (error) {
      return NextResponse.json(
        {
          message: "Webhook signature verification failed",
          error: error instanceof Error ? error.message : "Unknown error"
        },
        { status: 400 }
      );
    }
  } else {
    try {
      event = JSON.parse(body) as Stripe.Event;
    } catch {
      return NextResponse.json({ message: "Invalid webhook payload" }, { status: 400 });
    }
  }

  if (event.type === "account.updated") {
    const account = event.data.object as Stripe.Account;
    const result = await processStripeRiskSignal({
      disabledReason: account.requirements?.disabled_reason || null,
      payoutsEnabled: account.payouts_enabled,
      chargesEnabled: account.charges_enabled
    });

    return NextResponse.json({ received: true, result });
  }

  return NextResponse.json({ received: true, ignored: event.type });
}
