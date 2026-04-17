"use client";

import { useEffect, useState } from "react";
import { Activity } from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface HealthResponse {
  status: "ok" | "degraded";
  stripeHealthy: boolean;
  activeProcessorId: string | null;
  lastSwitchReason: string | null;
  lastSwitchAt: string | null;
  uptimeScore: number;
}

export function HealthMonitor() {
  const [health, setHealth] = useState<HealthResponse | null>(null);

  useEffect(() => {
    let mounted = true;
    const history: Array<{ minute: string; uptime: number }> = [];

    async function poll() {
      const response = await fetch("/api/health-check");
      const data = (await response.json()) as HealthResponse;

      if (!mounted) {
        return;
      }

      history.push({
        minute: new Date().toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit"
        }),
        uptime: data.uptimeScore
      });

      if (history.length > 12) {
        history.shift();
      }

      setHealth({ ...data, history: [...history] } as HealthResponse & { history: typeof history });
    }

    void poll();
    const id = setInterval(() => {
      void poll();
    }, 15000);

    return () => {
      mounted = false;
      clearInterval(id);
    };
  }, []);

  if (!health) {
    return null;
  }

  const chartData = (health as HealthResponse & {
    history: Array<{ minute: string; uptime: number }>;
  }).history;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity size={18} />
          Stripe Health Monitor
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-3">
          <Badge variant={health.stripeHealthy ? "success" : "danger"}>
            Stripe {health.stripeHealthy ? "healthy" : "risk detected"}
          </Badge>
          <Badge variant="default">Uptime score: {health.uptimeScore}%</Badge>
          {health.activeProcessorId ? (
            <Badge variant="warning">Active backup: {health.activeProcessorId}</Badge>
          ) : (
            <Badge variant="success">Routing on Stripe</Badge>
          )}
        </div>

        {health.lastSwitchReason ? (
          <p className="text-sm text-amber-300">
            Last failover: {health.lastSwitchReason} at {health.lastSwitchAt}
          </p>
        ) : (
          <p className="text-sm text-zinc-400">No failovers triggered in this cycle.</p>
        )}

        <div className="h-56 w-full rounded-lg border border-zinc-800 p-3">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="uptime" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.5} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#262626" strokeDasharray="3 3" />
              <XAxis dataKey="minute" stroke="#a1a1aa" />
              <YAxis domain={[85, 100]} stroke="#a1a1aa" />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="uptime"
                stroke="#3b82f6"
                fillOpacity={1}
                fill="url(#uptime)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
