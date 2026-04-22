import type { AppState, ProcessorName } from "@/types/state";

function findConfiguredProcessor(state: AppState, name: ProcessorName) {
  return state.processors.find((processor) => processor.name === name && processor.enabled);
}

export function chooseBestBackupProcessor(state: AppState): ProcessorName | null {
  const fallbackOrder = state.routing.fallbackOrder;

  for (const processorName of fallbackOrder) {
    const configured = findConfiguredProcessor(state, processorName);
    const health = state.health.processors[processorName];

    if (configured && health?.status === "ready") {
      return processorName;
    }
  }

  return null;
}

export function computeRoutingDecision(state: AppState) {
  const stripeStatus = state.health.stripe.status;

  if (stripeStatus === "healthy") {
    return {
      activeProcessor: "stripe" as ProcessorName,
      reason: "Stripe healthy"
    };
  }

  const backup = chooseBestBackupProcessor(state);

  if (backup) {
    return {
      activeProcessor: backup,
      reason: `Stripe ${stripeStatus}; failed over to ${backup}`
    };
  }

  return {
    activeProcessor: state.routing.activeProcessor,
    reason: `Stripe ${stripeStatus}; no ready backup processor configured`
  };
}

export function manualSwitchDecision(state: AppState, requestedProcessor: ProcessorName) {
  const configured = findConfiguredProcessor(state, requestedProcessor);

  if (!configured) {
    return {
      allowed: false,
      message: `${requestedProcessor} is not configured or enabled.`
    };
  }

  const health = state.health.processors[requestedProcessor];
  if (health.status !== "ready") {
    return {
      allowed: false,
      message: `${requestedProcessor} is not in ready state.`
    };
  }

  return {
    allowed: true,
    message: `Switched routing to ${requestedProcessor}.`
  };
}
