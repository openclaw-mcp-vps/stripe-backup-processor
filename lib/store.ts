import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import type {
  AccountHealth,
  AppState,
  CustomerAccess,
  HealthSnapshot,
  ProcessorConfig,
  ProcessorStatus,
  ProcessorType,
  WebhookDispatchLog
} from "@/types/processors";

const STORE_DIR = path.join(process.cwd(), "data");
const STORE_PATH = path.join(STORE_DIR, "state.json");
const MAX_FAILOVER_EVENTS = 120;
const MAX_HEALTH_HISTORY = 360;
const MAX_WEBHOOK_LOG = 360;

let lock: Promise<void> = Promise.resolve();

function nowIso() {
  return new Date().toISOString();
}

function buildDefaultProcessors(timestamp: string): ProcessorConfig[] {
  return [
    {
      id: "stripe-primary",
      type: "stripe",
      name: "Stripe Primary",
      priority: 1,
      enabled: true,
      status: "online",
      credentials: {},
      webhookUrl: "/api/stripe/webhook",
      createdAt: timestamp,
      updatedAt: timestamp
    },
    {
      id: "square-backup",
      type: "square",
      name: "Square Backup",
      priority: 2,
      enabled: false,
      status: "unconfigured",
      credentials: {},
      createdAt: timestamp,
      updatedAt: timestamp
    },
    {
      id: "paypal-backup",
      type: "paypal",
      name: "PayPal Backup",
      priority: 3,
      enabled: false,
      status: "unconfigured",
      credentials: {},
      createdAt: timestamp,
      updatedAt: timestamp
    }
  ];
}

function defaultState(): AppState {
  const timestamp = nowIso();
  return {
    accountHealth: "healthy",
    processors: buildDefaultProcessors(timestamp),
    activeProcessorId: "stripe-primary",
    failoverEvents: [],
    healthHistory: [
      {
        id: randomUUID(),
        timestamp,
        status: "healthy",
        reason: "System initialized",
        source: "system"
      }
    ],
    webhookDispatchLog: [],
    customers: []
  };
}

async function ensureStore() {
  await mkdir(STORE_DIR, { recursive: true });
  try {
    await readFile(STORE_PATH, "utf8");
  } catch {
    await writeFile(STORE_PATH, JSON.stringify(defaultState(), null, 2), "utf8");
  }
}

function normalizeState(input: AppState): AppState {
  const state = structuredClone(input);
  state.processors = [...state.processors].sort((a, b) => a.priority - b.priority);
  state.failoverEvents = state.failoverEvents.slice(-MAX_FAILOVER_EVENTS);
  state.healthHistory = state.healthHistory.slice(-MAX_HEALTH_HISTORY);
  state.webhookDispatchLog = state.webhookDispatchLog.slice(-MAX_WEBHOOK_LOG);
  return state;
}

export async function readState(): Promise<AppState> {
  await ensureStore();
  const raw = await readFile(STORE_PATH, "utf8");
  const parsed = JSON.parse(raw) as AppState;
  return normalizeState(parsed);
}

export async function writeState(nextState: AppState): Promise<void> {
  const normalized = normalizeState(nextState);
  await writeFile(STORE_PATH, JSON.stringify(normalized, null, 2), "utf8");
}

export async function withState<T>(mutate: (state: AppState) => Promise<T> | T): Promise<T> {
  let releaseLock: (() => void) | undefined;
  const nextLock = new Promise<void>((resolve) => {
    releaseLock = resolve;
  });
  const previousLock = lock;
  lock = lock.then(() => nextLock);

  await previousLock;
  try {
    const state = await readState();
    const result = await mutate(state);
    await writeState(state);
    return result;
  } finally {
    if (releaseLock) releaseLock();
  }
}

export function createProcessorId(type: ProcessorType) {
  return `${type}-${randomUUID().slice(0, 8)}`;
}

export function createHealthSnapshot(status: AccountHealth, reason: string, source: HealthSnapshot["source"]): HealthSnapshot {
  return {
    id: randomUUID(),
    timestamp: nowIso(),
    status,
    reason,
    source
  };
}

export function createWebhookLog(eventType: string, destinationProcessorId: string | null, delivered: boolean, notes: string): WebhookDispatchLog {
  return {
    id: randomUUID(),
    timestamp: nowIso(),
    eventType,
    destinationProcessorId,
    delivered,
    notes
  };
}

export async function markCustomerPaid(email: string, source: string, orderId?: string): Promise<CustomerAccess> {
  const normalizedEmail = email.trim().toLowerCase();
  return withState((state) => {
    const existing = state.customers.find((entry) => entry.email === normalizedEmail);
    if (existing) {
      existing.paidAt = nowIso();
      existing.source = source;
      existing.orderId = orderId;
      return existing;
    }

    const customer: CustomerAccess = {
      email: normalizedEmail,
      token: randomUUID(),
      paidAt: nowIso(),
      source,
      orderId
    };
    state.customers.push(customer);
    return customer;
  });
}

export async function findCustomerByEmail(email: string): Promise<CustomerAccess | null> {
  const normalizedEmail = email.trim().toLowerCase();
  const state = await readState();
  return state.customers.find((entry) => entry.email === normalizedEmail) ?? null;
}

export async function findCustomerByToken(token: string): Promise<CustomerAccess | null> {
  if (!token) return null;
  const state = await readState();
  return state.customers.find((entry) => entry.token === token) ?? null;
}

export async function upsertProcessor(input: {
  id?: string;
  type: ProcessorType;
  name: string;
  priority: number;
  enabled: boolean;
  status: ProcessorStatus;
  credentials: ProcessorConfig["credentials"];
  webhookUrl?: string;
}): Promise<ProcessorConfig> {
  return withState((state) => {
    const timestamp = nowIso();
    if (input.id) {
      const existing = state.processors.find((processor) => processor.id === input.id);
      if (existing) {
        existing.type = input.type;
        existing.name = input.name;
        existing.priority = input.priority;
        existing.enabled = input.enabled;
        existing.status = input.status;
        existing.credentials = input.credentials;
        existing.webhookUrl = input.webhookUrl;
        existing.updatedAt = timestamp;
        state.processors.sort((a, b) => a.priority - b.priority);
        return existing;
      }
    }

    const processor: ProcessorConfig = {
      id: createProcessorId(input.type),
      type: input.type,
      name: input.name,
      priority: input.priority,
      enabled: input.enabled,
      status: input.status,
      credentials: input.credentials,
      webhookUrl: input.webhookUrl,
      createdAt: timestamp,
      updatedAt: timestamp
    };

    state.processors.push(processor);
    state.processors.sort((a, b) => a.priority - b.priority);

    return processor;
  });
}

export async function removeProcessor(id: string): Promise<boolean> {
  return withState((state) => {
    const before = state.processors.length;
    state.processors = state.processors.filter((processor) => processor.id !== id);
    if (state.activeProcessorId === id) {
      state.activeProcessorId = state.processors[0]?.id ?? null;
    }
    return state.processors.length < before;
  });
}
