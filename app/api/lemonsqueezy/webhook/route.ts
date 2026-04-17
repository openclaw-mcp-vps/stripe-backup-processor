import crypto from "node:crypto";
import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { recordPaidEmail } from "@/lib/paywall";

interface LemonSqueezyWebhook {
  meta?: {
    event_name?: string;
  };
  data?: {
    id?: string;
    attributes?: {
      user_email?: string;
      customer_email?: string;
      status?: string;
    };
  };
}

function verifySignature(body: string, signature: string, secret: string) {
  const digest = crypto.createHmac("sha256", secret).update(body).digest("hex");
  const expected = Buffer.from(digest, "utf8");
  const received = Buffer.from(signature, "utf8");
  if (expected.length !== received.length) {
    return false;
  }
  return crypto.timingSafeEqual(expected, received);
}

export async function POST(request: Request) {
  const body = await request.text();
  const signature = (await headers()).get("x-signature") || "";
  const secret = process.env.LEMON_SQUEEZY_WEBHOOK_SECRET;

  if (!secret) {
    return NextResponse.json(
      { message: "LEMON_SQUEEZY_WEBHOOK_SECRET is missing" },
      { status: 500 }
    );
  }

  if (!verifySignature(body, signature, secret)) {
    return NextResponse.json({ message: "Invalid signature" }, { status: 401 });
  }

  const payload = JSON.parse(body) as LemonSqueezyWebhook;
  const event = payload.meta?.event_name;
  const email =
    payload.data?.attributes?.user_email || payload.data?.attributes?.customer_email;

  if (
    email &&
    (event === "order_created" ||
      event === "subscription_created" ||
      event === "subscription_payment_success")
  ) {
    await recordPaidEmail(email, event);
  }

  return NextResponse.json({ received: true, event });
}
