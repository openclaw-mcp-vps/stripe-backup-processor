export interface SquareSetupPayload {
  accessToken: string;
  locationId: string;
  environment: "sandbox" | "production";
}

export function validateSquareSetup(input: Partial<SquareSetupPayload>) {
  const errors: string[] = [];

  if (!input.accessToken || input.accessToken.length < 20) {
    errors.push("Square access token is missing or invalid.");
  }

  if (!input.locationId) {
    errors.push("Square location ID is required.");
  }

  if (!input.environment || !["sandbox", "production"].includes(input.environment)) {
    errors.push("Square environment must be sandbox or production.");
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

export function createSquareClient(config: SquareSetupPayload) {
  return {
    provider: "square",
    environment: config.environment,
    locationId: config.locationId,
    tokenFingerprint: `${config.accessToken.slice(0, 6)}...`
  };
}

export function summarizeSquareConfig(config: SquareSetupPayload) {
  return `Square ${config.environment} mode (location ${config.locationId})`;
}
