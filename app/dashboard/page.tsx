import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AlertCircle, ArrowLeft, ShieldCheck } from "lucide-react";
import { HealthMonitor } from "@/components/HealthMonitor";
import { LogoutButton } from "@/components/LogoutButton";
import { PaymentRouting } from "@/components/PaymentRouting";
import { ProcessorSetup } from "@/components/ProcessorSetup";
import { ACCESS_COOKIE_NAME, verifyAccessToken } from "@/lib/auth/access-cookie";
import { readAppState } from "@/lib/storage/state";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  const access = verifyAccessToken(token);

  if (!access) {
    redirect("/");
  }

  const state = await readAppState();

  return (
    <main className="mx-auto max-w-7xl px-6 pb-20 pt-8 md:px-10">
      <header className="mb-8 rounded-2xl border border-[#263040] bg-[#111827]/85 p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm text-[#9fb0c3] transition hover:text-[#d7e1ec]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to landing page
          </Link>
          <LogoutButton />
        </div>
        <h1 className="text-3xl font-semibold">Continuity Command Center</h1>
        <p className="mt-2 max-w-4xl text-sm leading-relaxed text-[#9fb0c3]">
          This dashboard keeps backup processors warm and routing policies ready so suspension events do not
          interrupt checkout.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#2c3647] bg-[#0f1622] px-3 py-1 text-[#d7e1ec]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#7ee787]" />
            Access: {access.email}
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#2c3647] bg-[#0f1622] px-3 py-1 text-[#d7e1ec]">
            <AlertCircle className="h-3.5 w-3.5 text-[#00c2a8]" />
            Active route: {state.routing.activeProcessor.toUpperCase()}
          </span>
        </div>
      </header>

      <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
        <ProcessorSetup initialProcessors={state.processors} />
        <PaymentRouting initialRouting={state.routing} initialHealth={state.health} />
      </div>

      <div className="mt-6">
        <HealthMonitor initialHealth={state.health} initialWebhookAudit={state.webhookAudit} />
      </div>
    </main>
  );
}
