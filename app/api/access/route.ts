import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createAccessToken } from "@/lib/access";
import { hasPaidAccess } from "@/lib/paywall";

const schema = z.object({
  email: z.string().email()
});

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Invalid email" }, { status: 400 });
  }

  const allowed = await hasPaidAccess(parsed.data.email);
  if (!allowed) {
    return NextResponse.json(
      {
        ok: false,
        message:
          "No paid subscription found for that email yet. Complete Lemon Squeezy checkout first."
      },
      { status: 403 }
    );
  }

  const token = createAccessToken(parsed.data.email);
  const cookieStore = await cookies();
  cookieStore.set("sbp_access", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30
  });

  return NextResponse.json({ ok: true });
}
