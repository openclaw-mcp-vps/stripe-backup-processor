"use client";

import { useEffect, useState } from "react";
import { Shuffle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface State {
  stripeHealthy: boolean;
  activeProcessorId: string | null;
}

export function PaymentSwitch() {
  const [state, setState] = useState<State | null>(null);
  const [loading, setLoading] = useState(false);

  async function refresh() {
    const response = await fetch("/api/backup-processors");
    const data = (await response.json()) as State;
    setState(data);
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function failover(reason: string) {
    setLoading(true);

    await fetch("/api/backup-processors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "switch", reason })
    });

    await refresh();
    setLoading(false);
  }

  async function restore() {
    setLoading(true);

    await fetch("/api/backup-processors", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "restore" })
    });

    await refresh();
    setLoading(false);
  }

  if (!state) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shuffle size={18} />
          Automatic Payment Routing Control
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-sm text-zinc-300">
          Active path: {state.stripeHealthy ? "Stripe" : `Backup (${state.activeProcessorId})`}
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button
            disabled={loading}
            onClick={() => failover("Manual emergency failover from dashboard")}
          >
            Trigger Emergency Failover
          </Button>
          <Button disabled={loading} variant="secondary" onClick={restore}>
            Restore Stripe Routing
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
