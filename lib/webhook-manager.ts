import crypto from "node:crypto";
import { readJsonFile, writeJsonFile } from "@/lib/storage";

interface WebhookConfig {
  processorId: string;
  endpoint: string;
  secret: string;
  configuredAt: string;
}

interface WebhookState {
  webhooks: WebhookConfig[];
}

const DEFAULT_WEBHOOKS: WebhookState = {
  webhooks: []
};

export async function ensureWebhookConfiguration(processorId: string) {
  const state = await readJsonFile<WebhookState>(
    "webhooks.json",
    DEFAULT_WEBHOOKS
  );

  const existing = state.webhooks.find((item) => item.processorId === processorId);
  if (existing) {
    return existing;
  }

  const webhook: WebhookConfig = {
    processorId,
    endpoint: `/api/backup-processors?processor=${processorId}`,
    secret: crypto.randomUUID(),
    configuredAt: new Date().toISOString()
  };

  state.webhooks.push(webhook);
  await writeJsonFile("webhooks.json", state);
  return webhook;
}
