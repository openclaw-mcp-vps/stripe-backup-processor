import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ProcessorSetup } from "@/components/ProcessorSetup";
import { HealthMonitor } from "@/components/HealthMonitor";
import { PaymentSwitch } from "@/components/PaymentSwitch";
import { verifyAccessToken } from "@/lib/access";

export const metadata = {
  title: "Dashboard | Stripe Backup Processor",
  description: "Monitor Stripe risk and control instant payment processor failover."
};

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("sbp_access")?.value;

  if (!token || !verifyAccessToken(token)) {
    redirect("/?paywall=1");
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-8">
      <section className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-6">
        <h1 className="text-2xl font-bold">Payment Continuity Control Center</h1>
        <p className="mt-2 text-sm text-zinc-300">
          Configure backup processors, monitor Stripe health, and force or restore
          failover in seconds.
        </p>
      </section>
      <PaymentSwitch />
      <HealthMonitor />
      <ProcessorSetup />
    </main>
  );
}
