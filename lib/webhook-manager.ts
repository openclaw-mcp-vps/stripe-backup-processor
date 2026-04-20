import { withState } from "@/lib/store";
import type { ProcessorConfig } from "@/types/processors";
import { createWebhookLog } from "@/lib/store";

function buildProcessorWebhookUrl(processor: ProcessorConfig): string {
  if (processor.webhookUrl) return processor.webhookUrl;
  if (processor.type === "stripe") return "/api/stripe/webhook";
  if (processor.type === "square") return "/api/square/webhook";
  return "/api/paypal/webhook";
}

export async function syncWebhookTargets(baseUrl: string) {
  return withState((state) => {
    state.processors = state.processors.map((processor) => ({
      ...processor,
      webhookUrl: `${baseUrl}${buildProcessorWebhookUrl(processor)}`,
      updatedAt: new Date().toISOString()
    }));

    return state.processors;
  });
}

export async function routeEventToActiveProcessor(eventType: string, notes: string) {
  await withState((state) => {
    const active = state.processors.find((processor) => processor.id === state.activeProcessorId) ?? null;
    const delivered = Boolean(active?.enabled);
    state.webhookDispatchLog.push(
      createWebhookLog(
        eventType,
        active?.id ?? null,
        delivered,
        delivered
          ? `Delivered to ${active?.name ?? "unknown"}. ${notes}`
          : `No active processor available. ${notes}`
      )
    );
    state.lastWebhookEventAt = new Date().toISOString();
  });
}
