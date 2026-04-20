"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { ActivitySquare } from "lucide-react";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AccountHealth, HealthSnapshot } from "@/types/processors";

interface HealthMonitorProps {
  initialHistory: HealthSnapshot[];
  initialAccountHealth: AccountHealth;
}

const healthScale: Record<AccountHealth, number> = {
  suspended: 0,
  degraded: 1,
  healthy: 2
};

const statusLabel: Record<number, string> = {
  0: "Suspended",
  1: "Degraded",
  2: "Healthy"
};

export function HealthMonitor({ initialHistory, initialAccountHealth }: HealthMonitorProps) {
  const [history, setHistory] = useState<HealthSnapshot[]>(initialHistory);
  const [accountHealth, setAccountHealth] = useState<AccountHealth>(initialAccountHealth);

  useEffect(() => {
    const controller = new AbortController();
    let interval: NodeJS.Timeout | null = null;

    const load = async () => {
      const response = await fetch("/api/failover", { method: "GET", signal: controller.signal });
      if (!response.ok) return;
      const payload = (await response.json()) as {
        healthHistory: HealthSnapshot[];
        accountHealth: AccountHealth;
      };
      setHistory(payload.healthHistory);
      setAccountHealth(payload.accountHealth);
    };

    load();
    interval = setInterval(load, 12000);

    return () => {
      controller.abort();
      if (interval) clearInterval(interval);
    };
  }, []);

  const chartData = useMemo(
    () =>
      history.slice(-24).map((entry) => ({
        time: format(new Date(entry.timestamp), "HH:mm"),
        value: healthScale[entry.status],
        reason: entry.reason
      })),
    [history]
  );

  const latest = history[history.length - 1];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ActivitySquare className="h-5 w-5 text-[#9cd2ff]" />
          Stripe Health Monitor
        </CardTitle>
        <CardDescription>Webhook-driven health signals translated into failover-ready account status.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex flex-wrap items-center gap-3">
          <Badge
            variant={
              accountHealth === "healthy" ? "success" : accountHealth === "degraded" ? "warning" : "danger"
            }
          >
            Current status: {accountHealth}
          </Badge>
          {latest ? (
            <span className="text-sm text-[#9eb1c3]">
              Last update {format(new Date(latest.timestamp), "MMM d, HH:mm")}: {latest.reason}
            </span>
          ) : null}
        </div>

        <div className="h-64 rounded-lg border border-[#2b3b4c] bg-[#0d141d] p-3">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 8, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="healthGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#88edc3" stopOpacity={0.65} />
                  <stop offset="95%" stopColor="#88edc3" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#223245" strokeDasharray="3 3" />
              <XAxis dataKey="time" stroke="#7f96aa" fontSize={12} />
              <YAxis
                stroke="#7f96aa"
                fontSize={12}
                domain={[0, 2]}
                ticks={[0, 1, 2]}
                tickFormatter={(value) => statusLabel[value]}
              />
              <Tooltip
                contentStyle={{
                  background: "#0f1620",
                  border: "1px solid #2b3b4c",
                  color: "#f3f8ff"
                }}
                formatter={(value: number) => statusLabel[value]}
              />
              <Area type="monotone" dataKey="value" stroke="#88edc3" fill="url(#healthGradient)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
