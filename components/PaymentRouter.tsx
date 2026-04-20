"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { AlertTriangle, RefreshCcw, ShieldCheck, SwitchCamera } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toTitleCase } from "@/lib/utils";
import type { AccountHealth, FailoverEvent, ProcessorConfig, ProcessorType } from "@/types/processors";

interface PaymentRouterProps {
  initialProcessors: ProcessorConfig[];
  initialActiveProcessorId: string | null;
  initialFailoverEvents: FailoverEvent[];
  initialAccountHealth: AccountHealth;
}

export function PaymentRouter({
  initialProcessors,
  initialActiveProcessorId,
  initialFailoverEvents,
  initialAccountHealth
}: PaymentRouterProps) {
  const [processors, setProcessors] = useState(initialProcessors);
  const [activeProcessorId, setActiveProcessorId] = useState(initialActiveProcessorId);
  const [events, setEvents] = useState(initialFailoverEvents);
  const [accountHealth, setAccountHealth] = useState(initialAccountHealth);
  const [targetType, setTargetType] = useState<ProcessorType>("square");
  const [working, setWorking] = useState(false);

  const active = useMemo(
    () => processors.find((processor) => processor.id === activeProcessorId) ?? null,
    [processors, activeProcessorId]
  );

  const refresh = async () => {
    const response = await fetch("/api/failover", { method: "GET" });
    const payload = (await response.json()) as {
      processors: ProcessorConfig[];
      activeProcessor: ProcessorConfig | null;
      failoverEvents: FailoverEvent[];
      accountHealth: AccountHealth;
    };

    setProcessors(payload.processors);
    setActiveProcessorId(payload.activeProcessor?.id ?? null);
    setEvents(payload.failoverEvents);
    setAccountHealth(payload.accountHealth);
  };

  const runAction = async (
    action: "manual_failover" | "simulate_suspend" | "simulate_recover" | "health_ping",
    reason: string,
    target?: ProcessorType
  ) => {
    setWorking(true);
    await fetch("/api/failover", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ action, reason, targetType: target })
    });
    await refresh();
    setWorking(false);
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <SwitchCamera className="h-5 w-5 text-[#ffd166]" />
          Payment Router
        </CardTitle>
        <CardDescription>Trigger manual failover tests and inspect the latest processor transition history.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="rounded-lg border border-[#2b3b4c] bg-[#0d141d] p-4">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-[#9eb1c3]">Active processor:</p>
            <span className="font-semibold text-[#f8fbff]">{active?.name ?? "None selected"}</span>
            {active ? <Badge variant="outline">{toTitleCase(active.type)}</Badge> : null}
            <Badge
              variant={
                accountHealth === "healthy" ? "success" : accountHealth === "degraded" ? "warning" : "danger"
              }
            >
              Stripe {accountHealth}
            </Badge>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Button
            variant="secondary"
            onClick={() => runAction("simulate_suspend", "Operator simulation: Stripe disabled")}
            disabled={working}
          >
            <AlertTriangle className="mr-2 h-4 w-4" /> Simulate Stripe Suspension
          </Button>
          <Button
            variant="outline"
            onClick={() => runAction("simulate_recover", "Operator simulation: Stripe restored")}
            disabled={working}
          >
            <ShieldCheck className="mr-2 h-4 w-4" /> Simulate Stripe Recovery
          </Button>
          <div className="flex flex-col gap-2 sm:col-span-2 sm:flex-row sm:items-center">
            <select
              value={targetType}
              onChange={(event) => setTargetType(event.target.value as ProcessorType)}
              className="h-10 min-w-48 rounded-md border border-[#2a3a4d] bg-[#0f1620] px-3 text-sm"
            >
              <option value="square">Square</option>
              <option value="paypal">PayPal</option>
              <option value="stripe">Stripe</option>
            </select>
            <Button
              onClick={() => runAction("manual_failover", `Operator manual failover to ${targetType}`, targetType)}
              disabled={working}
            >
              Force Switch To {toTitleCase(targetType)}
            </Button>
            <Button variant="outline" onClick={refresh} disabled={working}>
              <RefreshCcw className="mr-2 h-4 w-4" /> Refresh
            </Button>
          </div>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[#9eb1c3]">Recent Failover Events</h3>
          {events.length === 0 ? (
            <p className="text-sm text-[#9eb1c3]">No processor transitions recorded yet.</p>
          ) : (
            events
              .slice()
              .reverse()
              .slice(0, 8)
              .map((event) => (
                <div key={event.id} className="rounded-lg border border-[#2b3b4c] bg-[#0f1620] p-3 text-sm">
                  <p className="text-[#f3f8ff]">
                    {event.fromProcessorId ?? "none"} → {event.toProcessorId ?? "none"}
                  </p>
                  <p className="text-[#9eb1c3]">
                    {format(new Date(event.timestamp), "MMM d, HH:mm:ss")} · {event.trigger.replace("_", " ")} · {event.reason}
                  </p>
                </div>
              ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
