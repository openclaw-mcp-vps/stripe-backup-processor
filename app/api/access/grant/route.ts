import { NextResponse } from "next/server";
import { z } from "zod";

import { ACCESS_COOKIE_NAME, hasPaidAccess } from "@/lib/access-control";

export const runtime = "nodejs";

const unlockSchema = z.object({
  email: z.string().email()
});

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = unlockSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        message: "Provide the billing email tied to your Stripe checkout."
      },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const purchased = await hasPaidAccess(email);

  if (!purchased) {
    return NextResponse.json(
      {
        message:
          "No completed Stripe purchase was found for that email yet. Finish checkout first, then retry unlock."
      },
      { status: 403 }
    );
  }

  const response = NextResponse.json({
    message: "Access granted. Redirecting to your continuity dashboard."
  });

  response.cookies.set({
    name: ACCESS_COOKIE_NAME,
    value: email,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ message: "Signed out." });
  response.cookies.set({
    name: ACCESS_COOKIE_NAME,
    value: "",
    expires: new Date(0),
    path: "/"
  });
  return response;
}
