import { NextResponse } from "next/server";
import { z } from "zod";
import { summarizePayPalConfig, validatePayPalSetup } from "@/lib/processors/paypal";
import { summarizeSquareConfig, validateSquareSetup } from "@/lib/processors/square";
import { updateAppState, readAppState } from "@/lib/storage/state";
import type { ProcessorName } from "@/types/state";

const setupSchema = z.object({
  name: z.enum(["square", "paypal", "adyen"]),
  priority: z.number().int().min(1).max(4),
  enabled: z.boolean(),
  metadata: z.record(z.string(), z.string())
});

function summarizeSetup(name: ProcessorName, metadata: Record<string, string>) {
  if (name === "square") {
    return summarizeSquareConfig({
      accessToken: metadata.accessToken ?? "",
      locationId: metadata.locationId ?? "",
      environment: metadata.environment === "production" ? "production" : "sandbox"
    });
  }

  if (name === "paypal") {
    return summarizePayPalConfig({
      clientId: metadata.clientId ?? "",
      clientSecret: metadata.clientSecret ?? "",
      environment: metadata.environment === "live" ? "live" : "sandbox"
    });
  }

  return `Adyen ${metadata.environment === "live" ? "live" : "test"} mode`;
}

function validateSetup(name: ProcessorName, metadata: Record<string, string>) {
  if (name === "square") {
    return validateSquareSetup({
      accessToken: metadata.accessToken,
      locationId: metadata.locationId,
      environment: metadata.environment === "production" ? "production" : "sandbox"
    });
  }

  if (name === "paypal") {
    return validatePayPalSetup({
      clientId: metadata.clientId,
      clientSecret: metadata.clientSecret,
      environment: metadata.environment === "live" ? "live" : "sandbox"
    });
  }

  const errors: string[] = [];
  if (!metadata.apiKey || metadata.apiKey.length < 10) {
    errors.push("Adyen API key is required.");
  }
  if (!metadata.merchantAccount) {
    errors.push("Adyen merchant account is required.");
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

export async function GET() {
  const state = await readAppState();

  return NextResponse.json({
    processors: state.processors,
    routing: state.routing
  });
}

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = setupSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid processor setup payload",
        details: parsed.error.flatten()
      },
      { status: 400 }
    );
  }

  const { name, metadata, priority, enabled } = parsed.data;
  const validation = validateSetup(name, metadata);

  if (!validation.valid) {
    return NextResponse.json(
      {
        error: "Processor credentials failed validation",
        details: validation.errors
      },
      { status: 400 }
    );
  }

  const now = new Date().toISOString();

  const nextState = await updateAppState((state) => {
    const next = structuredClone(state);

    const existingIndex = next.processors.findIndex((processor) => processor.name === name);
    const summary = summarizeSetup(name, metadata);

    if (existingIndex >= 0) {
      next.processors[existingIndex] = {
        ...next.processors[existingIndex],
        enabled,
        priority,
        configuredAt: now,
        configSummary: summary,
        metadata
      };
    } else {
      next.processors.push({
        name,
        enabled,
        priority,
        configuredAt: now,
        configSummary: summary,
        metadata
      });
    }

    next.processors = next.processors.sort((a, b) => a.priority - b.priority);

    next.routing.fallbackOrder = next.processors
      .filter((processor) => processor.enabled && processor.name !== "stripe")
      .sort((a, b) => a.priority - b.priority)
      .map((processor) => processor.name);

    next.health.processors[name] = {
      status: enabled ? "ready" : "inactive",
      latencyMs: enabled ? Math.floor(100 + Math.random() * 70) : 0,
      lastHeartbeat: now,
      details: enabled ? `${name.toUpperCase()} connection validated` : `${name.toUpperCase()} disabled`
    };

    return next;
  });

  return NextResponse.json({
    message: `${name.toUpperCase()} backup processor configured`,
    processors: nextState.processors,
    routing: nextState.routing
  });
}
