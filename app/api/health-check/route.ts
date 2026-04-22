import { NextResponse } from "next/server";
import { runHealthCheck } from "@/lib/monitoring/health-checker";

export async function GET() {
  const health = await runHealthCheck();

  return NextResponse.json({
    status: "ok",
    health
  });
}
