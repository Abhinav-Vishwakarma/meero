import type { DecisionOutcome, SimulatedActionResult } from '@meero/contracts';

/**
 * Safe dry-run simulator. Never performs real external side effects.
 * Refuses to execute actions unless the final decision is strictly "approve".
 */
export function simulateAction(params: {
  decision: DecisionOutcome;
  actionType: string;
  targetResource: string;
}): SimulatedActionResult {
  if (params.decision !== 'approve') {
    return {
      simulated: true,
      actionType: params.actionType,
      targetResource: params.targetResource,
      status: 'skipped',
      summary: `Simulated action skipped because decision is "${params.decision}".`,
    };
  }

  return {
    simulated: true,
    actionType: params.actionType,
    targetResource: params.targetResource,
    status: 'executed_simulated',
    summary: `Simulated execution of "${params.actionType}" on "${params.targetResource}" completed safely (no real side effects).`,
  };
}
