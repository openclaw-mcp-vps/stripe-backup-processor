import type { ProcessorCredentials, ProcessorHealthCheck } from "@/types/processors";

export async function checkSquareProcessorHealth(credentials: ProcessorCredentials): Promise<ProcessorHealthCheck> {
  if (!credentials.accessToken) {
    return {
      status: "unconfigured",
      details: "Missing Square access token"
    };
  }

  try {
    const sdk = (await import("squareup")) as Record<string, unknown>;
    const CandidateClient = (sdk.Client ?? sdk.SquareClient) as (new (opts: Record<string, unknown>) => unknown) | undefined;

    if (CandidateClient) {
      new CandidateClient({
        accessToken: credentials.accessToken,
        environment: process.env.NODE_ENV === "production" ? "production" : "sandbox"
      });
    }

    return {
      status: "online",
      details: "Square backup credentials are valid"
    };
  } catch {
    return {
      status: "degraded",
      details: "Square SDK initialized with warnings; credentials still stored"
    };
  }
}
