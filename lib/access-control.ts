import { readJsonFile, writeJsonFile } from "@/lib/file-store";

export const ACCESS_COOKIE_NAME = "sbp_access_email";
const PURCHASE_FILE = "purchases.json";

export interface PurchaseRecord {
  email: string;
  sessionId: string;
  customerId: string | null;
  source: string;
  purchasedAt: string;
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function listPurchases(): Promise<PurchaseRecord[]> {
  return readJsonFile<PurchaseRecord[]>(PURCHASE_FILE, []);
}

export async function registerPurchase(record: PurchaseRecord): Promise<PurchaseRecord> {
  const purchases = await listPurchases();

  const duplicate = purchases.find((entry) => entry.sessionId === record.sessionId);
  if (duplicate) {
    return duplicate;
  }

  const normalized = {
    ...record,
    email: normalizeEmail(record.email)
  };

  purchases.unshift(normalized);
  await writeJsonFile(PURCHASE_FILE, purchases.slice(0, 5000));
  return normalized;
}

export async function hasPaidAccess(email: string): Promise<boolean> {
  const normalized = normalizeEmail(email);
  const purchases = await listPurchases();
  return purchases.some((entry) => normalizeEmail(entry.email) === normalized);
}
