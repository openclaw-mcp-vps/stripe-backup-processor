"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Activity, LoaderCircle, ShieldAlert } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { HealthCheckResponse } from "@/lib/types";

function statusBadgeVariant(status: HealthCheckResponse["stripe"]["status"]) {
  if (status === "healthy") {
    return "success" as const;
  }

  if (status === "degraded") {
    return "warning" as const;
  }

  if (status === "suspended") {
    return "danger" as const;
  }

  return "default" as const;
}

export function HealthMonitor() {
  const [health, setHealth] = useState<HealthCheckResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchHealth = useCallback(async () => {
    try {
      const response = await fetch("/api/health-check", { cache: "no-store" });

      if (!response.ok) {
        throw new Error("Unable to fetch health diagnostics.");
      }

      const payload = (await response.json()) as HealthCheckResponse;
      setHealth(payload);
      setError(null);
    } catch (fetchError) {
      setError(fetchError instanceof Error ? fetchError.message : "Unknown health monitor error.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchHealth();
    const interval = setInterval(() => {
      void fetchHealth();
    }, 15000);

    return () => clearInterval(interval);
  }, [fetchHealth]);

  const routingLabel = useMemo(() => {
    if (!health) {
      return "Checking route";
    }

    return health.routing.liveProcessor === "stripe"
      ? "Stripe is live"
      : `${health.routing.liveProcessor.toUpperCase()} is live`;
  }, [health]);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex min-h-[220px] items-center justify-center">
          <LoaderCircle className="h-6 w-6 animate-spin text-emerald-400" />
        </CardContent>
      </Card>
    );
  }

  if (error || !health) {
    return (
      <Card className="border-rose-500/40">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-rose-300">
            <ShieldAlert className="h-5 w-5" />
            Monitor unavailable
          </CardTitle>
          <CardDescription className="text-rose-200/80">{error ?? "Health telemetry is unavailable right now."}</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-emerald-300" />
            Live Stripe Health Stream
          </span>
          <Badge variant={statusBadgeVariant(health.stripe.status)}>{health.stripe.status}</Badge>
        </CardTitle>
        <CardDescription className="text-slate-400">
          {health.stripe.message} Current routing: <span className="text-slate-200">{routingLabel}</span>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
            <p className="text-xs text-slate-400">Continuity score</p>
            <p className="mt-1 text-2xl font-semibold text-emerald-300">{health.continuityScore}</p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
            <p className="text-xs text-slate-400">Ready backups</p>
            <p className="mt-1 text-2xl font-semibold text-slate-100">{health.processors.ready}</p>
          </div>
          <div className="rounded-lg border border-slate-800 bg-slate-950/70 p-3">
            <p className="text-xs text-slate-400">Telemetry points</p>
            <p className="mt-1 text-2xl font-semibold text-slate-100">{health.timeline.length}</p>
          </div>
        </div>
        <div className="h-64 rounded-lg border border-slate-800 bg-slate-950/70 p-2">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={health.timeline} margin={{ left: 8, right: 8, top: 12, bottom: 12 }}>
              <CartesianGrid stroke="#1e293b" strokeDasharray="4 4" />
              <XAxis dataKey="time" stroke="#64748b" tickLine={false} axisLine={false} minTickGap={25} />
              <YAxis stroke="#64748b" tickLine={false} axisLine={false} domain={[0, 100]} />
              <Tooltip
                contentStyle={{
                  background: "#0f172a",
                  border: "1px solid #334155",
                  borderRadius: "8px",
                  color: "#e2e8f0"
                }}
              />
              <Line type="monotone" dataKey="score" stroke="#34d399" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
