export type ProcessorName = "stripe" | "square" | "paypal" | "adyen";

export type StripeHealthStatus = "healthy" | "degraded" | "suspended";

export type ProcessorRuntimeStatus = "ready" | "inactive" | "error";

export interface ProcessorConfig {
  name: ProcessorName;
  enabled: boolean;
  priority: number;
  configuredAt: string;
  configSummary: string;
  metadata: Record<string, string>;
}

export interface ProcessorRuntimeHealth {
  status: ProcessorRuntimeStatus;
  latencyMs: number;
  lastHeartbeat: string;
  details: string;
}

export interface HealthSnapshot {
  stripe: {
    status: StripeHealthStatus;
    checkedAt: string;
    reason: string;
    recentSignals: string[];
  };
  processors: Record<ProcessorName, ProcessorRuntimeHealth>;
}

export interface RoutingState {
  activeProcessor: ProcessorName;
  failoverEnabled: boolean;
  fallbackOrder: ProcessorName[];
  lastSwitchedAt: string;
  lastSwitchReason: string;
}

export interface WebhookAuditEvent {
  id: string;
  source: "stripe";
  eventType: string;
  recordedAt: string;
  summary: string;
}

export interface PurchaseSession {
  id: string;
  amountTotal: number;
  currency: string;
  completedAt: string;
}

export interface PurchaseRecord {
  email: string;
  sessions: PurchaseSession[];
  updatedAt: string;
}

export interface AppState {
  processors: ProcessorConfig[];
  routing: RoutingState;
  health: HealthSnapshot;
  webhookAudit: WebhookAuditEvent[];
  purchases: PurchaseRecord[];
}
