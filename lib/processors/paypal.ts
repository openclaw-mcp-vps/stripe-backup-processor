export interface PayPalSetupPayload {
  clientId: string;
  clientSecret: string;
  environment: "sandbox" | "live";
}

export function validatePayPalSetup(input: Partial<PayPalSetupPayload>) {
  const errors: string[] = [];

  if (!input.clientId || input.clientId.length < 10) {
    errors.push("PayPal client ID is missing or invalid.");
  }

  if (!input.clientSecret || input.clientSecret.length < 10) {
    errors.push("PayPal client secret is missing or invalid.");
  }

  if (!input.environment || !["sandbox", "live"].includes(input.environment)) {
    errors.push("PayPal environment must be sandbox or live.");
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

export function createPayPalClient(config: PayPalSetupPayload) {
  return {
    provider: "paypal",
    environment: config.environment,
    clientFingerprint: `${config.clientId.slice(0, 6)}...`
  };
}

export function summarizePayPalConfig(config: PayPalSetupPayload) {
  return `PayPal ${config.environment} mode`;
}
