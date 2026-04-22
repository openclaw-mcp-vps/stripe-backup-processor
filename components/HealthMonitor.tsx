"use client";

import { useMemo, useState } from "react";
import { Activity, AlertTriangle, CircleCheck, RefreshCw } from "lucide-react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { HealthSnapshot, WebhookAuditEvent } from "@/types/state";

interface HealthMonitorProps {
  initialHealth: HealthSnapshot;
  initialWebhookAudit: WebhookAuditEvent[];
}

function statusColor(status: HealthSnapshot["stripe"]["status"]) {
  if (status === "healthy") {
    return "text-[#7ee787]";
  }

  if (status === "degraded") {
    return "text-[#ffb86b]";
  }

  return "text-[#ff6b6b]";
}

export function HealthMonitor({ initialHealth, initialWebhookAudit }: HealthMonitorProps) {
  const [health, setHealth] = useState(initialHealth);
  const [webhookAudit, setWebhookAudit] = useState(initialWebhookAudit);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chartData = useMemo(() => {
    const base = ["stripe", "square", "paypal", "adyen"] as const;

    return base.map((processor) => ({
      processor: processor.toUpperCase(),
      latency: health.processors[processor].latencyMs,
      status: health.processors[processor].status
    }));
  }, [health]);

  async function refreshHealth() {
    setIsRefreshing(true);
    setError(null);

    const response = await fetch("/api/health-check", {
      method: "GET",
      cache: "no-store"
    });

    if (!response.ok) {
      setError("Failed to refresh health checks.");
      setIsRefreshing(false);
      return;
    }

    const payload = (await response.json()) as {
      health: HealthSnapshot;
      status: string;
    };

    if (!payload.health) {
      setError("Unexpected health payload.");
      setIsRefreshing(false);
      return;
    }

    setHealth(payload.health);

    const setupResponse = await fetch("/api/processors/setup", {
      method: "GET",
      cache: "no-store"
    });

    if (setupResponse.ok) {
      const setupData = (await setupResponse.json()) as {
        routing?: { activeProcessor: string; lastSwitchReason: string };
      };

      const routing = setupData.routing;
      if (routing) {
        setWebhookAudit((current) => [
          {
            id: crypto.randomUUID(),
            source: "stripe",
            eventType: "health.refresh",
            recordedAt: new Date().toISOString(),
            summary: `active=${routing.activeProcessor}; ${routing.lastSwitchReason}`
          },
          ...current
        ]);
      }
    }

    setIsRefreshing(false);
  }

  return (
    <section className="rounded-2xl border border-[#263040] bg-[#111827]/80 p-6">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold">Stripe Health Monitor</h2>
          <p className="mt-1 text-sm text-[#9fb0c3]">
            Detect suspension indicators and keep backups warm before checkout impact.
          </p>
        </div>
        <button
          type="button"
          onClick={refreshHealth}
          disabled={isRefreshing}
          className="inline-flex items-center gap-2 rounded-lg border border-[#334155] bg-[#0d1117] px-3 py-2 text-sm text-[#d7e1ec] transition hover:border-[#4a5f7d] disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          Run Check
        </button>
      </div>

      <div className="mb-4 flex items-center gap-2 text-sm">
        <Activity className="h-4 w-4 text-[#00c2a8]" />
        <span className={statusColor(health.stripe.status)}>
          Stripe status: {health.stripe.status.toUpperCase()}
        </span>
      </div>

      <p className="mb-5 text-sm text-[#9fb0c3]">{health.stripe.reason}</p>

      <div className="mb-5 h-48 rounded-xl border border-[#2c3647] bg-[#0f1622] p-3">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="latency" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00c2a8" stopOpacity={0.7} />
                <stop offset="95%" stopColor="#00c2a8" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#233044" />
            <XAxis dataKey="processor" stroke="#89a0ba" />
            <YAxis stroke="#89a0ba" />
            <Tooltip
              cursor={{ stroke: "#3a4d68" }}
              contentStyle={{
                backgroundColor: "#0d1117",
                border: "1px solid #334155",
                color: "#d7e1ec"
              }}
            />
            <Area type="monotone" dataKey="latency" stroke="#00c2a8" fill="url(#latency)" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-medium text-[#d7e1ec]">Recent Signals</h3>
        {webhookAudit.length === 0 ? (
          <p className="text-sm text-[#7f8ea3]">No webhook signals recorded yet.</p>
        ) : (
          <ul className="space-y-2">
            {webhookAudit.slice(0, 6).map((entry) => (
              <li key={entry.id} className="rounded-lg border border-[#2c3647] bg-[#0f1622] p-3 text-xs text-[#9fb0c3]">
                <div className="mb-1 flex items-center gap-2 text-[#d7e1ec]">
                  {entry.summary.includes("suspended") ? (
                    <AlertTriangle className="h-3.5 w-3.5 text-[#ff6b6b]" />
                  ) : (
                    <CircleCheck className="h-3.5 w-3.5 text-[#7ee787]" />
                  )}
                  {entry.eventType}
                </div>
                <p>{entry.summary}</p>
                <p className="mt-1 text-[#7f8ea3]">{new Date(entry.recordedAt).toLocaleString()}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {error ? <p className="mt-3 text-sm text-[#ff6b6b]">{error}</p> : null}
    </section>
  );
}
