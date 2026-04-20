"use client";

import { useMemo, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { maskSecret, toTitleCase } from "@/lib/utils";
import type { ProcessorConfig } from "@/types/processors";

const formSchema = z.object({
  type: z.enum(["stripe", "square", "paypal"]),
  name: z.string().min(2),
  priority: z.coerce.number().int().min(1).max(20),
  enabled: z.boolean(),
  apiKey: z.string().optional(),
  accessToken: z.string().optional(),
  clientId: z.string().optional(),
  clientSecret: z.string().optional(),
  locationId: z.string().optional(),
  webhookSecret: z.string().optional()
});

type FormValues = z.infer<typeof formSchema>;

interface ProcessorSetupProps {
  initialProcessors: ProcessorConfig[];
}

export function ProcessorSetup({ initialProcessors }: ProcessorSetupProps) {
  const [processors, setProcessors] = useState<ProcessorConfig[]>(initialProcessors);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      type: "square",
      name: "",
      priority: processors.length + 1,
      enabled: true,
      apiKey: "",
      accessToken: "",
      clientId: "",
      clientSecret: "",
      locationId: "",
      webhookSecret: ""
    }
  });

  const sortedProcessors = useMemo(
    () => [...processors].sort((a, b) => a.priority - b.priority),
    [processors]
  );

  const refreshProcessors = async () => {
    const response = await fetch("/api/processors", { method: "GET" });
    const payload = (await response.json()) as { processors: ProcessorConfig[] };
    setProcessors(payload.processors);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    setSubmitting(true);
    setMessage(null);

    const response = await fetch("/api/processors", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        type: values.type,
        name: values.name,
        priority: values.priority,
        enabled: values.enabled,
        credentials: {
          apiKey: values.apiKey,
          accessToken: values.accessToken,
          clientId: values.clientId,
          clientSecret: values.clientSecret,
          locationId: values.locationId,
          webhookSecret: values.webhookSecret
        }
      })
    });

    if (!response.ok) {
      const payload = (await response.json()) as { error?: string };
      setMessage(payload.error ?? "Failed to save processor.");
      setSubmitting(false);
      return;
    }

    await refreshProcessors();
    setMessage("Processor saved. Failover priority table updated.");
    form.reset({
      ...values,
      name: "",
      apiKey: "",
      accessToken: "",
      clientId: "",
      clientSecret: "",
      locationId: "",
      webhookSecret: "",
      priority: processors.length + 1
    });
    setSubmitting(false);
  });

  const remove = async (id: string) => {
    const response = await fetch(`/api/processors?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (response.ok) {
      await refreshProcessors();
      setMessage("Processor removed.");
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Processor Configuration</CardTitle>
        <CardDescription>
          Add and prioritize backup processors now so failover can route instantly during Stripe incidents.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <form className="grid gap-4 lg:grid-cols-2" onSubmit={onSubmit}>
          <div className="space-y-2">
            <label className="text-sm text-[#9eb1c3]" htmlFor="processor-type">
              Processor
            </label>
            <select
              id="processor-type"
              className="h-10 w-full rounded-md border border-[#2a3a4d] bg-[#0f1620] px-3 text-sm"
              {...form.register("type")}
            >
              <option value="stripe">Stripe</option>
              <option value="square">Square</option>
              <option value="paypal">PayPal</option>
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#9eb1c3]" htmlFor="processor-name">
              Display Name
            </label>
            <Input id="processor-name" placeholder="Square Backup #1" {...form.register("name")} />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#9eb1c3]" htmlFor="priority">
              Priority (1 = first)
            </label>
            <Input id="priority" type="number" min={1} max={20} {...form.register("priority")} />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#9eb1c3]" htmlFor="accessToken">
              Access Token / API Key
            </label>
            <Input id="accessToken" placeholder="Live token" {...form.register("accessToken")} />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#9eb1c3]" htmlFor="apiKey">
              Stripe API Key (optional)
            </label>
            <Input id="apiKey" placeholder="sk_live_..." {...form.register("apiKey")} />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#9eb1c3]" htmlFor="clientId">
              Client ID
            </label>
            <Input id="clientId" placeholder="PayPal client id" {...form.register("clientId")} />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#9eb1c3]" htmlFor="clientSecret">
              Client Secret
            </label>
            <Input id="clientSecret" placeholder="PayPal client secret" {...form.register("clientSecret")} />
          </div>
          <div className="space-y-2">
            <label className="text-sm text-[#9eb1c3]" htmlFor="locationId">
              Location ID
            </label>
            <Input id="locationId" placeholder="Square location" {...form.register("locationId")} />
          </div>
          <div className="space-y-2 lg:col-span-2">
            <label className="text-sm text-[#9eb1c3]" htmlFor="webhookSecret">
              Webhook Secret (optional)
            </label>
            <Input id="webhookSecret" placeholder="Processor-specific webhook secret" {...form.register("webhookSecret")} />
          </div>
          <label className="flex items-center gap-2 text-sm text-[#9eb1c3] lg:col-span-2">
            <input type="checkbox" className="h-4 w-4" {...form.register("enabled")} />
            Enable this processor for automatic failover
          </label>
          <div className="lg:col-span-2">
            <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
              {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Plus className="mr-2 h-4 w-4" />} Save Processor
            </Button>
          </div>
        </form>

        {message ? <p className="text-sm text-[#88edc3]">{message}</p> : null}

        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-[#9eb1c3]">Configured Processors</h3>
          {sortedProcessors.map((processor) => (
            <div key={processor.id} className="flex flex-col gap-3 rounded-lg border border-[#2b3b4c] bg-[#0e1520] p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-[#f3f8ff]">{processor.name}</span>
                  <Badge variant={processor.status === "online" ? "success" : processor.status === "degraded" ? "warning" : "outline"}>
                    {toTitleCase(processor.status)}
                  </Badge>
                  <Badge variant="outline">{toTitleCase(processor.type)}</Badge>
                  <Badge variant="outline">Priority {processor.priority}</Badge>
                </div>
                <p className="text-xs text-[#90a6b9]">
                  Token: {maskSecret(processor.credentials.accessToken || processor.credentials.apiKey)} · Client ID:{" "}
                  {maskSecret(processor.credentials.clientId)}
                </p>
              </div>
              {processor.id !== "stripe-primary" ? (
                <Button variant="outline" size="sm" onClick={() => remove(processor.id)}>
                  <Trash2 className="mr-2 h-4 w-4" /> Remove
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
