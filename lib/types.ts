export type ProcessorType = "square" | "paypal" | "manual";

export type ProcessorStatus = "ready" | "degraded" | "disabled";

export interface BackupProcessorPublic {
  id: string;
  processor: ProcessorType;
  displayName: string;
  priority: number;
  status: ProcessorStatus;
  feePercent: number;
  webhookUrl: string;
  lastValidatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type StripeHealthStatus = "healthy" | "degraded" | "suspended" | "unknown";

export interface StripeHealthEvent {
  id: string;
  status: StripeHealthStatus;
  source: string;
  message: string;
  score: number;
  detectedAt: string;
}

export interface StripeHealthSnapshot {
  status: StripeHealthStatus;
  score: number;
  source: string;
  message: string;
  lastEventAt: string | null;
}

export interface RoutingDecision {
  liveProcessor: "stripe" | ProcessorType | "manual";
  fallbackProcessor: ProcessorType | null;
  instantFailoverReady: boolean;
  reason: string;
}

export interface HealthCheckResponse {
  status: "ok";
  checkedAt: string;
  continuityScore: number;
  stripe: StripeHealthSnapshot;
  routing: RoutingDecision;
  processors: {
    total: number;
    ready: number;
    degraded: number;
    disabled: number;
  };
  timeline: Array<{
    time: string;
    score: number;
    label: StripeHealthStatus;
  }>;
}
