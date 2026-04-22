"use client";

import { useState } from "react";
import { ArrowRightLeft, ShieldCheck, TriangleAlert } from "lucide-react";
import type { HealthSnapshot, RoutingState } from "@/types/state";

interface PaymentRoutingProps {
  initialRouting: RoutingState;
  initialHealth: HealthSnapshot;
}

export function PaymentRouting({ initialRouting, initialHealth }: PaymentRoutingProps) {
  const [routing, setRouting] = useState(initialRouting);
  const [health, setHealth] = useState(initialHealth);
  const [reason, setReason] = useState("Manual continuity test");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function switchProcessor(processor: "stripe" | "square" | "paypal" | "adyen") {
    setMessage(null);
    setError(null);

    const response = await fetch("/api/processors/switch", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ processor, reason })
    });

    const payload = (await response.json()) as {
      message?: string;
      error?: string;
      routing?: RoutingState;
      health?: HealthSnapshot;
    };

    if (!response.ok) {
      setError(payload.error ?? "Unable to switch processor.");
      return;
    }

    if (payload.routing) {
      setRouting(payload.routing);
    }

    if (payload.health) {
      setHealth(payload.health);
    }

    setMessage(payload.message ?? `Switched to ${processor}.`);
  }

  const active = routing.activeProcessor;

  return (
    <section className="rounded-2xl border border-[#263040] bg-[#111827]/80 p-6">
      <div className="mb-5">
        <h2 className="text-xl font-semibold">Payment Routing Control</h2>
        <p className="mt-1 text-sm text-[#9fb0c3]">
          Route traffic to healthy processors automatically or manually during risk windows.
        </p>
      </div>

      <div className="mb-5 rounded-xl border border-[#2c3647] bg-[#0f1622] p-4">
        <p className="text-xs uppercase tracking-wide text-[#7f8ea3]">Active Processor</p>
        <p className="mt-1 text-2xl font-semibold uppercase text-[#e6edf3]">{active}</p>
        <p className="mt-1 text-sm text-[#9fb0c3]">{routing.lastSwitchReason}</p>
        <p className="mt-2 text-xs text-[#7f8ea3]">Last switch: {new Date(routing.lastSwitchedAt).toLocaleString()}</p>
      </div>

      <label className="mb-3 block text-sm text-[#9fb0c3]" htmlFor="switch-reason">
        Switch reason
      </label>
      <input
        id="switch-reason"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        className="mb-4 w-full rounded-lg border border-[#334155] bg-[#0d1117] px-3 py-2 text-[#e6edf3]"
      />

      <div className="grid gap-2 sm:grid-cols-2">
        {(["stripe", "square", "paypal", "adyen"] as const).map((processor) => {
          const runtime = health.processors[processor];
          const disabled = processor === active || runtime.status !== "ready";

          return (
            <button
              key={processor}
              type="button"
              disabled={disabled}
              onClick={() => switchProcessor(processor)}
              className="inline-flex items-center justify-between rounded-lg border border-[#334155] bg-[#0d1117] px-3 py-2 text-sm text-[#d7e1ec] transition hover:border-[#4a5f7d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="uppercase">{processor}</span>
              <span className="inline-flex items-center gap-1 text-xs text-[#9fb0c3]">
                <ArrowRightLeft className="h-3.5 w-3.5" />
                {runtime.status}
              </span>
            </button>
          );
        })}
      </div>

      <div className="mt-5 rounded-xl border border-[#2c3647] bg-[#0f1622] p-3 text-sm text-[#9fb0c3]">
        <p className="mb-2 font-medium text-[#d7e1ec]">Fallback order</p>
        <p>{routing.fallbackOrder.map((processor) => processor.toUpperCase()).join(" → ") || "None configured"}</p>
      </div>

      {message ? (
        <p className="mt-3 inline-flex items-center gap-2 text-sm text-[#7ee787]">
          <ShieldCheck className="h-4 w-4" />
          {message}
        </p>
      ) : null}
      {error ? (
        <p className="mt-3 inline-flex items-center gap-2 text-sm text-[#ff6b6b]">
          <TriangleAlert className="h-4 w-4" />
          {error}
        </p>
      ) : null}
    </section>
  );
}
