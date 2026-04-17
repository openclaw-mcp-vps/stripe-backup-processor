import { readJsonFile, writeJsonFile } from "@/lib/storage";

interface PaywallState {
  paidEmails: string[];
  grants: Array<{ email: string; grantedAt: string; source: string }>;
}

const DEFAULT_PAYWALL_STATE: PaywallState = {
  paidEmails: [],
  grants: []
};

export async function recordPaidEmail(email: string, source: string) {
  const state = await readJsonFile<PaywallState>(
    "paywall.json",
    DEFAULT_PAYWALL_STATE
  );
  const normalized = email.trim().toLowerCase();

  if (!state.paidEmails.includes(normalized)) {
    state.paidEmails.push(normalized);
  }

  state.grants.unshift({
    email: normalized,
    grantedAt: new Date().toISOString(),
    source
  });

  await writeJsonFile("paywall.json", state);
  return state;
}

export async function hasPaidAccess(email: string) {
  const state = await readJsonFile<PaywallState>(
    "paywall.json",
    DEFAULT_PAYWALL_STATE
  );
  return state.paidEmails.includes(email.trim().toLowerCase());
}
