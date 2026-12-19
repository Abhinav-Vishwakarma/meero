import type { ActorContext } from '@meero/authorization';
import type {
  AdvisoryDecisionSignals,
  DecisionEvaluationOutput,
  DecisionRequestInput,
} from '@meero/contracts';
import type { RunEventHub } from '@meero/events';
import type { VerifiedClerkIdentity } from '@meero/identity';
import type { Logger, MetricsCollector, ModelUsageRecord } from '@meero/observability';

export interface ReadinessProbeResult {
  db: 'ok' | 'degraded';
  cache: 'ok' | 'degraded';
}

export interface RateLimiter {
  check(key: string): Promise<{ allowed: boolean }>;
}

export interface ResolvedActorContext extends ActorContext {
  isDemoOrg: boolean;
}

export interface SemanticSignalsResult {
  signals: AdvisoryDecisionSignals | undefined;
  usage: ModelUsageRecord | undefined;
}

export interface AppDependencies {
  logger: Logger;
  metrics: MetricsCollector;
  eventHub: RunEventHub;
  enableSwagger: boolean;
  corsAllowedOrigins: readonly string[];
  rateLimiter: RateLimiter;
  verifyToken: (token: string) => Promise<VerifiedClerkIdentity>;
  resolveActor: (identity: VerifiedClerkIdentity) => Promise<ResolvedActorContext | null>;
  evaluateDecision: (
    input: DecisionRequestInput,
    advisorySignals?: AdvisoryDecisionSignals,
  ) => DecisionEvaluationOutput;
  evaluateSemanticSignals?: (context: string) => Promise<SemanticSignalsResult>;
  checkReadiness: () => Promise<ReadinessProbeResult>;
}
