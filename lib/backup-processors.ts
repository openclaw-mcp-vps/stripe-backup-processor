import { randomUUID } from "node:crypto";
import { readJsonFile, writeJsonFile } from "@/lib/storage";

export type ProcessorType = "square" | "paypal" | "adyen" | "manual";

export interface BackupProcessor {
  id: string;
  name: string;
  type: ProcessorType;
  priority: number;
  status: "standby" | "active" | "disabled";
  webhookConfigured: boolean;
  lastHeartbeat: string;
  createdAt: string;
}

interface BackupState {
  processors: BackupProcessor[];
  activeProcessorId: string | null;
  stripeHealthy: boolean;
  lastSwitchReason: string | null;
  lastSwitchAt: string | null;
}

const DEFAULT_STATE: BackupState = {
  processors: [
    {
      id: "default-square",
      name: "Square Primary Backup",
      type: "square",
      priority: 1,
      status: "standby",
      webhookConfigured: true,
      lastHeartbeat: new Date().toISOString(),
      createdAt: new Date().toISOString()
    },
    {
      id: "default-paypal",
      name: "PayPal Secondary Backup",
      type: "paypal",
      priority: 2,
      status: "standby",
      webhookConfigured: true,
      lastHeartbeat: new Date().toISOString(),
      createdAt: new Date().toISOString()
    }
  ],
  activeProcessorId: null,
  stripeHealthy: true,
  lastSwitchReason: null,
  lastSwitchAt: null
};

async function loadState() {
  return readJsonFile<BackupState>("backup-processors.json", DEFAULT_STATE);
}

async function saveState(state: BackupState) {
  await writeJsonFile("backup-processors.json", state);
}

export async function listBackupProcessors() {
  const state = await loadState();
  return state;
}

export async function addBackupProcessor(
  input: Omit<BackupProcessor, "id" | "createdAt" | "lastHeartbeat" | "status">
) {
  const state = await loadState();
  const processor: BackupProcessor = {
    id: randomUUID(),
    status: "standby",
    createdAt: new Date().toISOString(),
    lastHeartbeat: new Date().toISOString(),
    ...input
  };

  state.processors.push(processor);
  state.processors.sort((a, b) => a.priority - b.priority);
  await saveState(state);
  return processor;
}

export async function triggerFailover(reason: string) {
  const state = await loadState();
  const candidate = state.processors
    .filter((processor) => processor.status !== "disabled")
    .sort((a, b) => a.priority - b.priority)[0];

  if (!candidate) {
    return {
      switched: false,
      message: "No backup processors configured"
    };
  }

  state.processors = state.processors.map((processor) => ({
    ...processor,
    status: processor.id === candidate.id ? "active" : "standby",
    lastHeartbeat: new Date().toISOString()
  }));

  state.activeProcessorId = candidate.id;
  state.stripeHealthy = false;
  state.lastSwitchReason = reason;
  state.lastSwitchAt = new Date().toISOString();

  await saveState(state);

  return {
    switched: true,
    activeProcessor: candidate,
    switchedAt: state.lastSwitchAt
  };
}

export async function markStripeHealthy() {
  const state = await loadState();
  state.stripeHealthy = true;
  state.activeProcessorId = null;
  state.lastSwitchReason = null;
  await saveState(state);
  return state;
}
