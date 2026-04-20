export const processorTypes = ["stripe", "square", "paypal"] as const;

export type ProcessorType = (typeof processorTypes)[number];

export const processorStatuses = ["online", "degraded", "offline", "unconfigured"] as const;

export type ProcessorStatus = (typeof processorStatuses)[number];

export const accountHealthStates = ["healthy", "degraded", "suspended"] as const;

export type AccountHealth = (typeof accountHealthStates)[number];

export const failoverTriggers = ["stripe_suspension", "stripe_recovery", "manual", "health_check"] as const;

export type FailoverTrigger = (typeof failoverTriggers)[number];

export interface ProcessorCredentials {
  apiKey?: string;
  accessToken?: string;
  clientId?: string;
  clientSecret?: string;
  locationId?: string;
  webhookSecret?: string;
}

export interface ProcessorConfig {
  id: string;
  type: ProcessorType;
  name: string;
  priority: number;
  enabled: boolean;
  status: ProcessorStatus;
  credentials: ProcessorCredentials;
  webhookUrl?: string;
  lastCheckedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface FailoverEvent {
  id: string;
  timestamp: string;
  fromProcessorId: string | null;
  toProcessorId: string | null;
  trigger: FailoverTrigger;
  reason: string;
  accountHealth: AccountHealth;
}

export interface HealthSnapshot {
  id: string;
  timestamp: string;
  status: AccountHealth;
  reason: string;
  source: "stripe_webhook" | "manual" | "system";
}

export interface WebhookDispatchLog {
  id: string;
  timestamp: string;
  eventType: string;
  destinationProcessorId: string | null;
  delivered: boolean;
  notes: string;
}

export interface CustomerAccess {
  email: string;
  token: string;
  paidAt: string;
  source: string;
  orderId?: string;
}

export interface AppState {
  accountHealth: AccountHealth;
  processors: ProcessorConfig[];
  activeProcessorId: string | null;
  failoverEvents: FailoverEvent[];
  healthHistory: HealthSnapshot[];
  webhookDispatchLog: WebhookDispatchLog[];
  customers: CustomerAccess[];
  lastWebhookEventAt?: string;
}

export interface ProcessorHealthCheck {
  status: ProcessorStatus;
  details: string;
}
