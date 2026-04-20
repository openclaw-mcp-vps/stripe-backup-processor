import { randomUUID } from "node:crypto";

import type { AccountHealth, FailoverEvent, FailoverTrigger, ProcessorConfig, ProcessorType } from "@/types/processors";
import { createHealthSnapshot, readState, withState } from "@/lib/store";

interface FailoverResult {
  changed: boolean;
  previousProcessorId: string | null;
  nextProcessorId: string | null;
  accountHealth: AccountHealth;
  reason: string;
}

function choosePrimaryStripe(processors: ProcessorConfig[]) {
  return processors
    .filter((processor) => processor.type === "stripe" && processor.enabled)
    .sort((a, b) => a.priority - b.priority)[0] ?? null;
}

function chooseBackupProcessor(processors: ProcessorConfig[], targetType?: ProcessorType) {
  const pool = processors.filter((processor) => processor.enabled && processor.type !== "stripe");
  const sorted = pool.sort((a, b) => a.priority - b.priority);

  if (targetType) {
    return sorted.find((processor) => processor.type === targetType) ?? null;
  }

  return (
    sorted.find((processor) => processor.status === "online") ??
    sorted.find((processor) => processor.status === "degraded") ??
    sorted.find((processor) => processor.status === "unconfigured") ??
    sorted[0] ??
    null
  );
}

function createFailoverEvent(event: Omit<FailoverEvent, "id" | "timestamp">): FailoverEvent {
  return {
    ...event,
    id: randomUUID(),
    timestamp: new Date().toISOString()
  };
}

export async function updateAccountHealth(status: AccountHealth, reason: string, source: "stripe_webhook" | "manual" | "system") {
  await withState((state) => {
    state.accountHealth = status;
    state.healthHistory.push(createHealthSnapshot(status, reason, source));
  });
}

export async function runFailover(trigger: FailoverTrigger, reason: string, targetType?: ProcessorType): Promise<FailoverResult> {
  return withState((state) => {
    const previousProcessorId = state.activeProcessorId;
    const processors = [...state.processors].sort((a, b) => a.priority - b.priority);

    let nextProcessorId: string | null = previousProcessorId;

    if (trigger === "stripe_suspension" || state.accountHealth === "suspended") {
      nextProcessorId = chooseBackupProcessor(processors, targetType)?.id ?? previousProcessorId;
    } else if (trigger === "manual") {
      if (targetType === "stripe") {
        nextProcessorId = choosePrimaryStripe(processors)?.id ?? previousProcessorId;
      } else {
        nextProcessorId = chooseBackupProcessor(processors, targetType)?.id ?? previousProcessorId;
      }
    } else {
      nextProcessorId = choosePrimaryStripe(processors)?.id ?? chooseBackupProcessor(processors)?.id ?? previousProcessorId;
    }

    const changed = previousProcessorId !== nextProcessorId;

    if (changed) {
      state.activeProcessorId = nextProcessorId;
      state.failoverEvents.push(
        createFailoverEvent({
          fromProcessorId: previousProcessorId,
          toProcessorId: nextProcessorId,
          trigger,
          reason,
          accountHealth: state.accountHealth
        })
      );
    }

    return {
      changed,
      previousProcessorId,
      nextProcessorId,
      accountHealth: state.accountHealth,
      reason
    };
  });
}

export async function recoverPrimaryStripe(reason: string): Promise<FailoverResult> {
  await updateAccountHealth("healthy", reason, "system");
  return runFailover("stripe_recovery", reason, "stripe");
}

export async function suspendAndFailover(reason: string): Promise<FailoverResult> {
  await updateAccountHealth("suspended", reason, "system");
  return runFailover("stripe_suspension", reason);
}

export async function getFailoverSnapshot() {
  const state = await readState();
  const activeProcessor = state.processors.find((processor) => processor.id === state.activeProcessorId) ?? null;

  return {
    accountHealth: state.accountHealth,
    activeProcessor,
    processors: state.processors,
    failoverEvents: state.failoverEvents,
    healthHistory: state.healthHistory,
    webhookDispatchLog: state.webhookDispatchLog
  };
}
