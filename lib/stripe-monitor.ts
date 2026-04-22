import cron from "node-cron";

import { readJsonFile, writeJsonFile } from "@/lib/file-store";
import type { StripeHealthEvent, StripeHealthSnapshot, StripeHealthStatus } from "@/lib/types";

const STRIPE_HEALTH_FILE = "stripe-health-events.json";
const FRESHNESS_WINDOW_MINUTES = 20;

function statusScore(status: StripeHealthStatus): number {
  if (status === "healthy") {
    return 100;
  }

  if (status === "degraded") {
    return 60;
  }

  if (status === "suspended") {
    return 10;
  }

  return 40;
}

function makeEventId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function isEventFresh(timestamp: string) {
  const last = new Date(timestamp).getTime();
  const now = Date.now();
  const ageMs = now - last;
  return ageMs <= FRESHNESS_WINDOW_MINUTES * 60 * 1000;
}

export async function listStripeHealthEvents(limit = 32): Promise<StripeHealthEvent[]> {
  const events = await readJsonFile<StripeHealthEvent[]>(STRIPE_HEALTH_FILE, []);
  return [...events]
    .sort((a, b) => new Date(b.detectedAt).getTime() - new Date(a.detectedAt).getTime())
    .slice(0, limit);
}

export async function recordStripeHealthEvent(entry: {
  status: StripeHealthStatus;
  source: string;
  message: string;
  score?: number;
  detectedAt?: string;
}): Promise<StripeHealthEvent> {
  const events = await readJsonFile<StripeHealthEvent[]>(STRIPE_HEALTH_FILE, []);

  const event: StripeHealthEvent = {
    id: makeEventId(),
    status: entry.status,
    source: entry.source,
    message: entry.message,
    score: entry.score ?? statusScore(entry.status),
    detectedAt: entry.detectedAt ?? new Date().toISOString()
  };

  events.unshift(event);
  await writeJsonFile(STRIPE_HEALTH_FILE, events.slice(0, 1000));
  return event;
}

export async function getStripeHealthSnapshot(): Promise<StripeHealthSnapshot> {
  const [latest] = await listStripeHealthEvents(1);

  if (!latest) {
    return {
      status: "unknown",
      score: statusScore("unknown"),
      source: "bootstrap",
      message: "No Stripe webhook events received yet. Connect the webhook endpoint to start live monitoring.",
      lastEventAt: null
    };
  }

  if (latest.status !== "suspended" && !isEventFresh(latest.detectedAt)) {
    return {
      status: "degraded",
      score: 55,
      source: "monitor_freshness",
      message: "Stripe health signal is stale. Webhook traffic has been quiet beyond the freshness threshold.",
      lastEventAt: latest.detectedAt
    };
  }

  return {
    status: latest.status,
    score: latest.score,
    source: latest.source,
    message: latest.message,
    lastEventAt: latest.detectedAt
  };
}

function scheduleHeartbeat() {
  cron.schedule("*/10 * * * *", async () => {
    const [latest] = await listStripeHealthEvents(1);

    if (!latest || !isEventFresh(latest.detectedAt)) {
      await recordStripeHealthEvent({
        status: "degraded",
        source: "heartbeat",
        message: "No Stripe webhooks observed in the last 20 minutes. Backup routing remains armed.",
        score: 58
      });
    }
  });
}

declare global {
  // eslint-disable-next-line no-var
  var __stripeMonitorCronStarted: boolean | undefined;
}

export function ensureStripeMonitorCronStarted() {
  if (globalThis.__stripeMonitorCronStarted) {
    return;
  }

  scheduleHeartbeat();
  globalThis.__stripeMonitorCronStarted = true;
}
