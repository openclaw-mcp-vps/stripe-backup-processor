import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { AppState, ProcessorName } from "@/types/state";

const DATA_DIR = path.join(process.cwd(), "data");
const STATE_FILE = path.join(DATA_DIR, "app-state.json");

function nowIso() {
  return new Date().toISOString();
}

function defaultProcessorHealth() {
  const timestamp = nowIso();

  return {
    stripe: {
      status: "ready" as const,
      latencyMs: 120,
      lastHeartbeat: timestamp,
      details: "Stripe routing is active"
    },
    square: {
      status: "inactive" as const,
      latencyMs: 0,
      lastHeartbeat: timestamp,
      details: "Square backup not configured"
    },
    paypal: {
      status: "inactive" as const,
      latencyMs: 0,
      lastHeartbeat: timestamp,
      details: "PayPal backup not configured"
    },
    adyen: {
      status: "inactive" as const,
      latencyMs: 0,
      lastHeartbeat: timestamp,
      details: "Adyen backup not configured"
    }
  };
}

function createDefaultState(): AppState {
  const timestamp = nowIso();

  return {
    processors: [
      {
        name: "stripe",
        enabled: true,
        priority: 0,
        configuredAt: timestamp,
        configSummary: "Primary processor",
        metadata: {}
      }
    ],
    routing: {
      activeProcessor: "stripe",
      failoverEnabled: true,
      fallbackOrder: ["square", "paypal", "adyen"],
      lastSwitchedAt: timestamp,
      lastSwitchReason: "Initial setup"
    },
    health: {
      stripe: {
        status: "healthy",
        checkedAt: timestamp,
        reason: "No suspension indicators detected",
        recentSignals: []
      },
      processors: defaultProcessorHealth()
    },
    webhookAudit: [],
    purchases: []
  };
}

async function ensureStateFile() {
  await mkdir(DATA_DIR, { recursive: true });

  try {
    await readFile(STATE_FILE, "utf8");
  } catch {
    const initialState = createDefaultState();
    await writeFile(STATE_FILE, JSON.stringify(initialState, null, 2), "utf8");
  }
}

function sanitizeProcessorOrder(order: ProcessorName[]): ProcessorName[] {
  const deduped = Array.from(new Set(order));
  const eligible: ProcessorName[] = ["square", "paypal", "adyen", "stripe"];

  return deduped.filter((processor) => eligible.includes(processor));
}

function normalizeState(input: unknown): AppState {
  const defaults = createDefaultState();

  if (!input || typeof input !== "object") {
    return defaults;
  }

  const state = input as Partial<AppState>;
  const processors = Array.isArray(state.processors) && state.processors.length > 0 ? state.processors : defaults.processors;

  return {
    processors,
    routing: {
      activeProcessor: state.routing?.activeProcessor ?? defaults.routing.activeProcessor,
      failoverEnabled: state.routing?.failoverEnabled ?? defaults.routing.failoverEnabled,
      fallbackOrder: sanitizeProcessorOrder(state.routing?.fallbackOrder ?? defaults.routing.fallbackOrder),
      lastSwitchedAt: state.routing?.lastSwitchedAt ?? defaults.routing.lastSwitchedAt,
      lastSwitchReason: state.routing?.lastSwitchReason ?? defaults.routing.lastSwitchReason
    },
    health: {
      stripe: {
        status: state.health?.stripe?.status ?? defaults.health.stripe.status,
        checkedAt: state.health?.stripe?.checkedAt ?? defaults.health.stripe.checkedAt,
        reason: state.health?.stripe?.reason ?? defaults.health.stripe.reason,
        recentSignals: state.health?.stripe?.recentSignals ?? defaults.health.stripe.recentSignals
      },
      processors: {
        ...defaultProcessorHealth(),
        ...(state.health?.processors ?? {})
      }
    },
    webhookAudit: Array.isArray(state.webhookAudit) ? state.webhookAudit.slice(-100) : [],
    purchases: Array.isArray(state.purchases) ? state.purchases : []
  };
}

let writeQueue: Promise<void> = Promise.resolve();

export async function readAppState(): Promise<AppState> {
  await ensureStateFile();
  const raw = await readFile(STATE_FILE, "utf8");
  const parsed = JSON.parse(raw) as unknown;
  return normalizeState(parsed);
}

export async function updateAppState(
  updater: (state: AppState) => AppState | Promise<AppState>
): Promise<AppState> {
  let nextState: AppState = createDefaultState();

  writeQueue = writeQueue.then(async () => {
    const current = await readAppState();
    const updated = await updater(current);
    const normalized = normalizeState(updated);
    const tmpPath = `${STATE_FILE}.tmp`;

    await writeFile(tmpPath, JSON.stringify(normalized, null, 2), "utf8");
    await rename(tmpPath, STATE_FILE);
    nextState = normalized;
  });

  await writeQueue;
  return nextState;
}
