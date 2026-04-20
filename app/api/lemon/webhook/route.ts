import { createHmac, timingSafeEqual } from "node:crypto";

import { NextResponse } from "next/server";

import { markCustomerPaid } from "@/lib/store";

export const runtime = "nodejs";

interface LemonWebhookPayload {
  meta?: {
    event_name?: string;
    custom_data?: {
      email?: string;
    };
  };
  data?: {
    id?: string;
    attributes?: {
      user_email?: string;
      customer_email?: string;
      identifier?: string;
      status?: string;
    };
  };
}

function isValidSignature(body: string, signature: string, secret: string) {
  const digest = createHmac("sha256", secret).update(body).digest("hex");
  const expected = Buffer.from(digest, "utf8");
  const received = Buffer.from(signature, "utf8");

  if (expected.length !== received.length) {
    return false;
  }

  return timingSafeEqual(expected, received);
}

function shouldGrantAccess(eventName: string) {
  return ["order_created", "subscription_created", "subscription_payment_success"].includes(eventName);
}

export async function POST(request: Request) {
  const secret = process.env.LEMON_SQUEEZY_WEBHOOK_SECRET;
  const signature = request.headers.get("x-signature");
  const body = await request.text();

  if (!secret) {
    return NextResponse.json({ error: "LEMON_SQUEEZY_WEBHOOK_SECRET is not configured" }, { status: 500 });
  }

  if (!signature || !isValidSignature(body, signature, secret)) {
    return NextResponse.json({ error: "Invalid Lemon Squeezy webhook signature" }, { status: 401 });
  }

  const payload = JSON.parse(body) as LemonWebhookPayload;
  const eventName = payload.meta?.event_name ?? "unknown";
  const email = payload.data?.attributes?.user_email ?? payload.data?.attributes?.customer_email ?? payload.meta?.custom_data?.email;
  const orderId = payload.data?.attributes?.identifier ?? payload.data?.id;

  if (email && shouldGrantAccess(eventName)) {
    await markCustomerPaid(email, `lemon:${eventName}`, orderId);
  }

  return NextResponse.json({
    received: true,
    eventName,
    customerEmail: email ?? null
  });
}
