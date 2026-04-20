import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { HealthMonitor } from "@/components/HealthMonitor";
import { PaymentRouter } from "@/components/PaymentRouter";
import { ProcessorSetup } from "@/components/ProcessorSetup";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ACCESS_COOKIE_NAME, getAccessSession } from "@/lib/access";
import { readState } from "@/lib/store";

export default async function DashboardPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ACCESS_COOKIE_NAME)?.value;
  const session = await getAccessSession(token);

  if (!session) {
    redirect("/?paywall=locked");
  }

  const state = await readState();
  const activeProcessor = state.processors.find((processor) => processor.id === state.activeProcessorId) ?? null;

  return (
    <main className="mx-auto flex w-full max-w-7xl flex-col gap-8 px-6 pb-20 pt-8 sm:px-10">
      <Card className="border-[#314860] bg-[#121e2b]">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
              <Badge variant="warning" className="w-fit">
                Paid Dashboard Access
              </Badge>
              <CardTitle className="text-3xl">Payment Failover Control Center</CardTitle>
              <p className="text-sm text-[#a8bfd1]">
                Signed in as {session.email}. Configure backup processors, monitor Stripe account health, and test failover routing.
              </p>
            </div>
            <div className="rounded-lg border border-[#2b3b4c] bg-[#0f1620] px-4 py-3 text-right text-sm text-[#9eb1c3]">
              <p>Active route</p>
              <p className="text-lg font-semibold text-[#f3f8ff]">{activeProcessor?.name ?? "None"}</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-[#8ea7bb]">
            Tip: simulate a Stripe suspension below before production rollout to confirm failover priorities and webhook continuity.
          </p>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <ProcessorSetup initialProcessors={state.processors} />
        <HealthMonitor initialHistory={state.healthHistory} initialAccountHealth={state.accountHealth} />
      </div>

      <PaymentRouter
        initialProcessors={state.processors}
        initialActiveProcessorId={state.activeProcessorId}
        initialFailoverEvents={state.failoverEvents}
        initialAccountHealth={state.accountHealth}
      />
    </main>
  );
}
