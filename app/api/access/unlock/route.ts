import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ACCESS_COOKIE_NAME, accessCookieOptions, createAccessToken } from "@/lib/auth/access-cookie";
import { readAppState } from "@/lib/storage/state";

const unlockSchema = z.object({
  email: z.string().email()
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = unlockSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Enter the email address used in Stripe checkout."
      },
      { status: 400 }
    );
  }

  const normalizedEmail = parsed.data.email.trim().toLowerCase();
  const state = await readAppState();
  const purchase = state.purchases.find((record) => record.email === normalizedEmail);

  if (!purchase || purchase.sessions.length === 0) {
    return NextResponse.json(
      {
        error:
          "No completed Stripe checkout found for that email yet. Confirm webhook delivery, then try again."
      },
      { status: 403 }
    );
  }

  const cookieStore = await cookies();
  cookieStore.set(ACCESS_COOKIE_NAME, createAccessToken(normalizedEmail), accessCookieOptions);

  return NextResponse.json({
    message: "Dashboard access unlocked. Redirecting..."
  });
}
