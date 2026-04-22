import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { ACCESS_COOKIE_NAME } from "@/lib/auth/access-cookie";

export async function POST() {
  const cookieStore = await cookies();
  cookieStore.delete(ACCESS_COOKIE_NAME);

  return NextResponse.json({
    message: "Signed out"
  });
}
