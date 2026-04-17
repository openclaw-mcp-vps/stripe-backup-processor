"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

const schema = z.object({
  name: z.string().min(2),
  type: z.enum(["square", "paypal", "adyen", "manual"]),
  priority: z.coerce.number().int().min(1).max(10)
});

type FormValues = z.infer<typeof schema>;

interface Processor {
  id: string;
  name: string;
  type: string;
  priority: number;
  status: "standby" | "active" | "disabled";
  webhookConfigured: boolean;
}

export function ProcessorSetup() {
  const [processors, setProcessors] = useState<Processor[]>([]);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      type: "square",
      priority: 3
    }
  });

  async function refresh() {
    const response = await fetch("/api/backup-processors");
    const data = (await response.json()) as { processors: Processor[] };
    setProcessors(data.processors || []);
  }

  useEffect(() => {
    void refresh();
  }, []);

  async function onSubmit(values: FormValues) {
    setError(null);

    const response = await fetch("/api/backup-processors", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values)
    });

    if (!response.ok) {
      setError("Could not save processor. Confirm values and try again.");
      return;
    }

    form.reset({
      name: "",
      type: values.type,
      priority: values.priority + 1
    });

    await refresh();
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck size={18} />
          Backup Processor Configuration
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="grid gap-3 md:grid-cols-4"
        >
          <Input placeholder="Display name" {...form.register("name")} />
          <select
            className="h-10 rounded-md border border-zinc-700 bg-zinc-900 px-3 text-sm"
            {...form.register("type")}
          >
            <option value="square">Square</option>
            <option value="paypal">PayPal</option>
            <option value="adyen">Adyen</option>
            <option value="manual">Manual fallback</option>
          </select>
          <Input type="number" min={1} max={10} {...form.register("priority")} />
          <Button type="submit">Add Backup</Button>
        </form>
        {error ? <p className="text-sm text-red-300">{error}</p> : null}

        <div className="space-y-2">
          {processors.map((processor) => (
            <div
              key={processor.id}
              className="flex items-center justify-between rounded-lg border border-zinc-800 px-4 py-3"
            >
              <div>
                <p className="font-medium">{processor.name}</p>
                <p className="text-xs text-zinc-400">
                  {processor.type.toUpperCase()} • Priority {processor.priority}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    processor.status === "active"
                      ? "success"
                      : processor.status === "disabled"
                        ? "danger"
                        : "default"
                  }
                >
                  {processor.status}
                </Badge>
                <Badge variant={processor.webhookConfigured ? "success" : "warning"}>
                  webhook {processor.webhookConfigured ? "ready" : "missing"}
                </Badge>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
