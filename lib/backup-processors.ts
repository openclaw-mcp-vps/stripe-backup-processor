import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

import { readJsonFile, writeJsonFile } from "@/lib/file-store";
import type { BackupProcessorPublic, ProcessorStatus, ProcessorType } from "@/lib/types";

interface ProcessorCredentials {
  apiKey: string;
  secret: string;
}

interface BackupProcessorRecord extends BackupProcessorPublic {
  encryptedCredentials: string;
}

export interface UpsertBackupProcessorInput {
  id?: string;
  processor: ProcessorType;
  displayName: string;
  priority: number;
  feePercent: number;
  webhookUrl: string;
  credentials: ProcessorCredentials;
}

const PROCESSOR_FILE = "backup-processors.json";

const DEFAULT_PROCESSORS: BackupProcessorRecord[] = [
  {
    id: "square-primary-backup",
    processor: "square",
    displayName: "Square Online Payments",
    priority: 1,
    status: "degraded",
    feePercent: 2.9,
    webhookUrl: "https://stripe-backup-processor.com/api/webhooks/square",
    lastValidatedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    encryptedCredentials: ""
  },
  {
    id: "paypal-secondary-backup",
    processor: "paypal",
    displayName: "PayPal Checkout",
    priority: 2,
    status: "degraded",
    feePercent: 3.49,
    webhookUrl: "https://stripe-backup-processor.com/api/webhooks/paypal",
    lastValidatedAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    encryptedCredentials: ""
  }
];

function getEncryptionKey() {
  const seed = process.env.STRIPE_WEBHOOK_SECRET ?? "stripe-backup-processor-local-secret";
  return createHash("sha256").update(seed).digest();
}

function encryptCredentials(credentials: ProcessorCredentials): string {
  if (!credentials.apiKey && !credentials.secret) {
    return "";
  }

  const iv = randomBytes(12);
  const key = getEncryptionKey();
  const cipher = createCipheriv("aes-256-gcm", key, iv);

  const payload = JSON.stringify(credentials);
  const encrypted = Buffer.concat([cipher.update(payload, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return [iv.toString("base64"), authTag.toString("base64"), encrypted.toString("base64")].join(".");
}

function decryptCredentials(payload: string): ProcessorCredentials {
  if (!payload) {
    return { apiKey: "", secret: "" };
  }

  const [ivBase64, tagBase64, encryptedBase64] = payload.split(".");
  if (!ivBase64 || !tagBase64 || !encryptedBase64) {
    return { apiKey: "", secret: "" };
  }

  const iv = Buffer.from(ivBase64, "base64");
  const authTag = Buffer.from(tagBase64, "base64");
  const encrypted = Buffer.from(encryptedBase64, "base64");

  const decipher = createDecipheriv("aes-256-gcm", getEncryptionKey(), iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString("utf8");
  const parsed = JSON.parse(decrypted) as ProcessorCredentials;

  return {
    apiKey: parsed.apiKey ?? "",
    secret: parsed.secret ?? ""
  };
}

function mapRecordToPublic(record: BackupProcessorRecord): BackupProcessorPublic {
  return {
    id: record.id,
    processor: record.processor,
    displayName: record.displayName,
    priority: record.priority,
    status: record.status,
    feePercent: record.feePercent,
    webhookUrl: record.webhookUrl,
    lastValidatedAt: record.lastValidatedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt
  };
}

function sortProcessors(records: BackupProcessorRecord[]) {
  return records.sort((a, b) => a.priority - b.priority || a.displayName.localeCompare(b.displayName));
}

function buildProcessorStatus(record: UpsertBackupProcessorInput): ProcessorStatus {
  const hasCredentials = Boolean(record.credentials.apiKey && record.credentials.secret);
  const hasWebhook = Boolean(record.webhookUrl);

  if (!hasCredentials || !hasWebhook) {
    return "degraded";
  }

  return "ready";
}

export async function listBackupProcessors(): Promise<BackupProcessorPublic[]> {
  const records = await readJsonFile<BackupProcessorRecord[]>(PROCESSOR_FILE, DEFAULT_PROCESSORS);
  return sortProcessors(records).map(mapRecordToPublic);
}

export async function listBackupProcessorsWithCredentials(): Promise<
  Array<BackupProcessorPublic & { credentials: ProcessorCredentials }>
> {
  const records = await readJsonFile<BackupProcessorRecord[]>(PROCESSOR_FILE, DEFAULT_PROCESSORS);
  return sortProcessors(records).map((record) => ({
    ...mapRecordToPublic(record),
    credentials: decryptCredentials(record.encryptedCredentials)
  }));
}

export async function upsertBackupProcessor(input: UpsertBackupProcessorInput): Promise<BackupProcessorPublic> {
  const records = await readJsonFile<BackupProcessorRecord[]>(PROCESSOR_FILE, DEFAULT_PROCESSORS);

  const now = new Date().toISOString();
  const id =
    input.id ?? `${input.processor}-${input.displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}`;

  const existingIndex = records.findIndex((record) => record.id === id);

  const encryptedCredentials = encryptCredentials(input.credentials);

  const nextRecord: BackupProcessorRecord = {
    id,
    processor: input.processor,
    displayName: input.displayName,
    priority: input.priority,
    status: buildProcessorStatus(input),
    feePercent: input.feePercent,
    webhookUrl: input.webhookUrl,
    lastValidatedAt: encryptedCredentials ? now : null,
    createdAt: existingIndex >= 0 ? records[existingIndex].createdAt : now,
    updatedAt: now,
    encryptedCredentials: encryptedCredentials || (existingIndex >= 0 ? records[existingIndex].encryptedCredentials : "")
  };

  if (existingIndex >= 0) {
    records[existingIndex] = nextRecord;
  } else {
    records.push(nextRecord);
  }

  await writeJsonFile(PROCESSOR_FILE, sortProcessors(records));
  return mapRecordToPublic(nextRecord);
}

export async function updateBackupProcessorStatus(id: string, status: ProcessorStatus): Promise<BackupProcessorPublic | null> {
  const records = await readJsonFile<BackupProcessorRecord[]>(PROCESSOR_FILE, DEFAULT_PROCESSORS);
  const index = records.findIndex((record) => record.id === id);

  if (index < 0) {
    return null;
  }

  records[index] = {
    ...records[index],
    status,
    updatedAt: new Date().toISOString()
  };

  await writeJsonFile(PROCESSOR_FILE, sortProcessors(records));
  return mapRecordToPublic(records[index]);
}

export async function removeBackupProcessor(id: string): Promise<boolean> {
  const records = await readJsonFile<BackupProcessorRecord[]>(PROCESSOR_FILE, DEFAULT_PROCESSORS);
  const filtered = records.filter((record) => record.id !== id);

  if (filtered.length === records.length) {
    return false;
  }

  await writeJsonFile(PROCESSOR_FILE, sortProcessors(filtered));
  return true;
}
