import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";

import { ACCESS_COOKIE_NAME, getAccessSession } from "@/lib/access";
import { findCustomerByEmail } from "@/lib/store";

const accessSchema = z.object({
  email: z.string().email()
});

export async function GET() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  const session = await getAccessSession(token);

  return NextResponse.json({
    access: Boolean(session),
    email: session?.email ?? null
  });
}

export async function POST(request: Request) {
  try {
    const payload = accessSchema.parse(await request.json());
    const customer = await findCustomerByEmail(payload.email);

    if (!customer) {
      return NextResponse.json(
        {
          error: "No purchase found for that email yet. Complete checkout first, then retry after your payment confirmation."
        },
        { status: 403 }
      );
    }

    const response = NextResponse.json({
      access: true,
      email: customer.email
    });

    response.cookies.set(ACCESS_COOKIE_NAME, customer.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: 60 * 60 * 24 * 30,
      path: "/"
    });

    return response;
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Valid email is required" }, { status: 400 });
    }

    return NextResponse.json({ error: "Unable to validate access" }, { status: 500 });
  }
}

export async function DELETE() {
  const response = NextResponse.json({ access: false });
  response.cookies.set(ACCESS_COOKIE_NAME, "", {
    path: "/",
    expires: new Date(0)
  });
  return response;
}
