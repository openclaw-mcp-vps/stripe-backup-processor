"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { BackupProcessorPublic } from "@/lib/types";

const processorSchema = z.object({
  processor: z.enum(["square", "paypal", "manual"]),
  displayName: z.string().min(3, "Use a descriptive processor name."),
  priority: z.number().int().min(1).max(20),
  feePercent: z.number().min(0).max(20),
  webhookUrl: z.string().url("Provide a valid HTTPS webhook URL."),
  apiKey: z.string().min(8, "Enter the processor API key."),
  secret: z.string().min(8, "Enter the processor secret.")
});

type ProcessorFormValues = z.infer<typeof processorSchema>;

interface ProcessorSetupFormProps {
  initialProcessors: BackupProcessorPublic[];
}

export function ProcessorSetupForm({ initialProcessors }: ProcessorSetupFormProps) {
  const [processors, setProcessors] = useState<BackupProcessorPublic[]>(initialProcessors);
  const [feedback, setFeedback] = useState<string>("");
  const [busyAction, setBusyAction] = useState<string>("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting }
  } = useForm<ProcessorFormValues>({
    resolver: zodResolver(processorSchema),
    defaultValues: {
      processor: "square",
      displayName: "",
      priority: 1,
      feePercent: 2.9,
      webhookUrl: "https://stripe-backup-processor.com/api/webhooks/processor",
      apiKey: "",
      secret: ""
    }
  });

  const onSubmit = async (values: ProcessorFormValues) => {
    setFeedback("");

    const response = await fetch("/api/backup-processors", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify(values)
    });

    const payload = (await response.json()) as {
      message: string;
      processors?: BackupProcessorPublic[];
    };

    if (!response.ok) {
      setFeedback(payload.message);
      return;
    }

    if (payload.processors) {
      setProcessors(payload.processors);
    }

    reset({
      ...values,
      displayName: "",
      apiKey: "",
      secret: ""
    });

    setFeedback(payload.message);
  };

  const toggleProcessorStatus = async (id: string, status: BackupProcessorPublic["status"]) => {
    setBusyAction(id);
    setFeedback("");

    const nextStatus = status === "disabled" ? "ready" : "disabled";

    const response = await fetch("/api/backup-processors", {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ id, status: nextStatus })
    });

    const payload = (await response.json()) as {
      message: string;
      processors?: BackupProcessorPublic[];
    };

    if (payload.processors) {
      setProcessors(payload.processors);
    }

    setFeedback(payload.message);
    setBusyAction("");
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
      <Card>
        <CardHeader>
          <CardTitle>Register Backup Processor</CardTitle>
          <CardDescription>
            Add credentials and webhook targets now so failover can happen in seconds when Stripe risk spikes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit(onSubmit)}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="processor">Processor</Label>
                <select
                  id="processor"
                  className="h-10 w-full rounded-md border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100"
                  {...register("processor")}
                >
                  <option value="square">Square</option>
                  <option value="paypal">PayPal</option>
                  <option value="manual">Manual fallback gateway</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="displayName">Display Name</Label>
                <Input id="displayName" placeholder="Square US Live" {...register("displayName")} />
                {errors.displayName ? <p className="text-xs text-rose-300">{errors.displayName.message}</p> : null}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="priority">Routing Priority</Label>
                <Input id="priority" type="number" min={1} max={20} {...register("priority", { valueAsNumber: true })} />
                {errors.priority ? <p className="text-xs text-rose-300">{errors.priority.message}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="feePercent">Fee %</Label>
                <Input
                  id="feePercent"
                  type="number"
                  step="0.01"
                  min={0}
                  max={20}
                  {...register("feePercent", { valueAsNumber: true })}
                />
                {errors.feePercent ? <p className="text-xs text-rose-300">{errors.feePercent.message}</p> : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="webhookUrl">Webhook URL</Label>
              <Input id="webhookUrl" {...register("webhookUrl")} />
              {errors.webhookUrl ? <p className="text-xs text-rose-300">{errors.webhookUrl.message}</p> : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="apiKey">API Key</Label>
                <Input id="apiKey" autoComplete="off" {...register("apiKey")} />
                {errors.apiKey ? <p className="text-xs text-rose-300">{errors.apiKey.message}</p> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="secret">Secret</Label>
                <Input id="secret" type="password" autoComplete="off" {...register("secret")} />
                {errors.secret ? <p className="text-xs text-rose-300">{errors.secret.message}</p> : null}
              </div>
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting ? "Saving processor..." : "Save Backup Processor"}
            </Button>

            {feedback ? <p className="text-sm text-slate-300">{feedback}</p> : null}
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Configured Processors</CardTitle>
          <CardDescription>Review readiness and disable any route you no longer trust.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {processors.map((processor) => (
            <div key={processor.id} className="rounded-lg border border-slate-800 bg-slate-950/80 p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-slate-100">{processor.displayName}</p>
                  <p className="text-xs uppercase tracking-wide text-slate-500">{processor.processor}</p>
                </div>
                <Badge
                  variant={
                    processor.status === "ready"
                      ? "success"
                      : processor.status === "degraded"
                        ? "warning"
                        : "danger"
                  }
                  className="gap-1"
                >
                  {processor.status === "ready" ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {processor.status}
                </Badge>
              </div>
              <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                <span>Priority #{processor.priority}</span>
                <span>{processor.feePercent.toFixed(2)}% fee</span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                className="mt-3 w-full"
                onClick={() => toggleProcessorStatus(processor.id, processor.status)}
                disabled={busyAction === processor.id}
              >
                {busyAction === processor.id ? (
                  <>
                    <RefreshCw className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                    Updating...
                  </>
                ) : processor.status === "disabled" ? (
                  "Enable Processor"
                ) : (
                  "Disable Processor"
                )}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
