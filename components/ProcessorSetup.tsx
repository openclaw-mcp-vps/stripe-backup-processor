"use client";

import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Save, Server } from "lucide-react";
import type { ProcessorConfig } from "@/types/state";

const setupSchema = z.object({
  name: z.enum(["square", "paypal", "adyen"]),
  priority: z.coerce.number().int().min(1).max(4),
  enabled: z.boolean(),
  environment: z.string().min(2),
  keyOne: z.string().min(3),
  keyTwo: z.string().min(3)
});

type SetupValues = z.infer<typeof setupSchema>;

interface ProcessorSetupProps {
  initialProcessors: ProcessorConfig[];
}

export function ProcessorSetup({ initialProcessors }: ProcessorSetupProps) {
  const [processors, setProcessors] = useState(initialProcessors);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<SetupValues>({
    resolver: zodResolver(setupSchema),
    defaultValues: {
      name: "square",
      priority: 1,
      enabled: true,
      environment: "sandbox",
      keyOne: "",
      keyTwo: ""
    }
  });

  const selectedName = form.watch("name");

  const fieldLabels = useMemo(() => {
    if (selectedName === "square") {
      return {
        keyOne: "Access Token",
        keyTwo: "Location ID",
        envLabel: "sandbox or production"
      };
    }

    if (selectedName === "paypal") {
      return {
        keyOne: "Client ID",
        keyTwo: "Client Secret",
        envLabel: "sandbox or live"
      };
    }

    return {
      keyOne: "API Key",
      keyTwo: "Merchant Account",
      envLabel: "test or live"
    };
  }, [selectedName]);

  async function onSubmit(values: SetupValues) {
    setStatusMessage(null);
    setError(null);

    const metadata: Record<string, string> = {
      environment: values.environment
    };

    if (values.name === "square") {
      metadata.accessToken = values.keyOne;
      metadata.locationId = values.keyTwo;
    }

    if (values.name === "paypal") {
      metadata.clientId = values.keyOne;
      metadata.clientSecret = values.keyTwo;
    }

    if (values.name === "adyen") {
      metadata.apiKey = values.keyOne;
      metadata.merchantAccount = values.keyTwo;
    }

    const response = await fetch("/api/processors/setup", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: values.name,
        priority: values.priority,
        enabled: values.enabled,
        metadata
      })
    });

    const payload = (await response.json()) as {
      message?: string;
      error?: string;
      details?: string[];
      processors?: ProcessorConfig[];
    };

    if (!response.ok) {
      setError(payload.error ?? payload.details?.join(" ") ?? "Processor setup failed.");
      return;
    }

    setStatusMessage(payload.message ?? "Processor updated.");
    if (payload.processors) {
      setProcessors(payload.processors);
    }
  }

  return (
    <section className="rounded-2xl border border-[#263040] bg-[#111827]/80 p-6">
      <div className="mb-5">
        <h2 className="text-xl font-semibold">Backup Processor Setup</h2>
        <p className="mt-1 text-sm text-[#9fb0c3]">
          Store backup credentials and order failover priority before risk events happen.
        </p>
      </div>

      <form className="grid gap-4 md:grid-cols-2" onSubmit={form.handleSubmit(onSubmit)}>
        <label className="space-y-1 text-sm text-[#9fb0c3]">
          Processor
          <select
            className="w-full rounded-lg border border-[#334155] bg-[#0d1117] px-3 py-2 text-[#e6edf3]"
            {...form.register("name")}
          >
            <option value="square">Square</option>
            <option value="paypal">PayPal</option>
            <option value="adyen">Adyen</option>
          </select>
        </label>

        <label className="space-y-1 text-sm text-[#9fb0c3]">
          Priority (1 is first fallback)
          <input
            type="number"
            min={1}
            max={4}
            className="w-full rounded-lg border border-[#334155] bg-[#0d1117] px-3 py-2 text-[#e6edf3]"
            {...form.register("priority")}
          />
        </label>

        <label className="space-y-1 text-sm text-[#9fb0c3]">
          Environment ({fieldLabels.envLabel})
          <input
            type="text"
            className="w-full rounded-lg border border-[#334155] bg-[#0d1117] px-3 py-2 text-[#e6edf3]"
            {...form.register("environment")}
          />
        </label>

        <label className="space-y-1 text-sm text-[#9fb0c3]">
          {fieldLabels.keyOne}
          <input
            type="text"
            className="w-full rounded-lg border border-[#334155] bg-[#0d1117] px-3 py-2 text-[#e6edf3]"
            {...form.register("keyOne")}
          />
        </label>

        <label className="space-y-1 text-sm text-[#9fb0c3] md:col-span-2">
          {fieldLabels.keyTwo}
          <input
            type="text"
            className="w-full rounded-lg border border-[#334155] bg-[#0d1117] px-3 py-2 text-[#e6edf3]"
            {...form.register("keyTwo")}
          />
        </label>

        <label className="inline-flex items-center gap-2 text-sm text-[#9fb0c3] md:col-span-2">
          <input type="checkbox" className="h-4 w-4" {...form.register("enabled")} />
          Enabled and eligible for failover
        </label>

        <button
          type="submit"
          disabled={form.formState.isSubmitting}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#00c2a8] px-4 py-2.5 font-semibold text-[#052d27] transition hover:bg-[#18d6bd] disabled:opacity-60 md:col-span-2"
        >
          <Save className="h-4 w-4" />
          Save Backup Processor
        </button>
      </form>

      {error ? <p className="mt-3 text-sm text-[#ff6b6b]">{error}</p> : null}
      {statusMessage ? <p className="mt-3 text-sm text-[#7ee787]">{statusMessage}</p> : null}

      <div className="mt-6 space-y-2">
        <h3 className="text-sm font-medium text-[#d7e1ec]">Configured processors</h3>
        {processors.map((processor) => (
          <article
            key={processor.name}
            className="flex items-start justify-between rounded-lg border border-[#2c3647] bg-[#0f1622] p-3 text-sm"
          >
            <div>
              <p className="font-semibold uppercase tracking-wide text-[#e6edf3]">{processor.name}</p>
              <p className="text-[#9fb0c3]">{processor.configSummary}</p>
            </div>
            <div className="text-right text-xs text-[#9fb0c3]">
              <p>Priority {processor.priority}</p>
              <p>{processor.enabled ? "Enabled" : "Disabled"}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-[#7ee787]">
                <Server className="h-3.5 w-3.5" />
                {new Date(processor.configuredAt).toLocaleDateString()}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
