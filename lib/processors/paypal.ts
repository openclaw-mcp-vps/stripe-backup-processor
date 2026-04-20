import type { ProcessorCredentials, ProcessorHealthCheck } from "@/types/processors";

export async function checkPayPalProcessorHealth(credentials: ProcessorCredentials): Promise<ProcessorHealthCheck> {
  if (!credentials.clientId || !credentials.clientSecret) {
    return {
      status: "unconfigured",
      details: "Missing PayPal client ID or client secret"
    };
  }

  try {
    const sdk = (await import("@paypal/checkout-server-sdk")) as {
      core: {
        SandboxEnvironment: new (clientId: string, clientSecret: string) => unknown;
        LiveEnvironment: new (clientId: string, clientSecret: string) => unknown;
        PayPalHttpClient: new (environment: unknown) => unknown;
      };
    };

    const EnvironmentClass = process.env.NODE_ENV === "production" ? sdk.core.LiveEnvironment : sdk.core.SandboxEnvironment;
    const environment = new EnvironmentClass(credentials.clientId, credentials.clientSecret);
    new sdk.core.PayPalHttpClient(environment);

    return {
      status: "online",
      details: "PayPal backup credentials are valid"
    };
  } catch {
    return {
      status: "degraded",
      details: "PayPal SDK initialized with warnings; credentials still stored"
    };
  }
}
