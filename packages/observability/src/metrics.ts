export interface ModelUsageMetricInput {
  provider: string;
  modelName: string;
  isFallback: boolean;
  inputTokens: number;
  outputTokens: number;
  latencyMs: number;
  status: 'success' | 'failed';
}

export interface MetricsSnapshot {
  requestsTotal: number;
  errorsTotal: number;
  routes: Record<string, { count: number; totalDurationMs: number; errors: number }>;
  modelCallsTotal: number;
  modelFallbacksTotal: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  models?: readonly unknown[];
}

export class MetricsCollector {
  private requestsTotal = 0;
  private errorsTotal = 0;
  private readonly routes = new Map<
    string,
    { count: number; totalDurationMs: number; errors: number }
  >();
  private modelCallsTotal = 0;
  private modelFallbacksTotal = 0;
  private totalInputTokens = 0;
  private totalOutputTokens = 0;
  private latestModelSnapshots: readonly unknown[] | undefined;

  setModelHealthSnapshots(snapshots: readonly unknown[]): void {
    this.latestModelSnapshots = snapshots;
  }

  recordRequest(route: string, statusCode: number, durationMs: number): void {
    this.requestsTotal += 1;
    const isError = statusCode >= 400;
    if (isError) this.errorsTotal += 1;

    const current = this.routes.get(route) ?? { count: 0, totalDurationMs: 0, errors: 0 };
    current.count += 1;
    current.totalDurationMs += Math.max(0, durationMs);
    if (isError) current.errors += 1;
    this.routes.set(route, current);
  }

  recordModelUsage(usage: ModelUsageMetricInput): void {
    this.modelCallsTotal += 1;
    if (usage.isFallback) this.modelFallbacksTotal += 1;
    this.totalInputTokens += Math.max(0, usage.inputTokens);
    this.totalOutputTokens += Math.max(0, usage.outputTokens);
  }

  snapshot(): MetricsSnapshot {
    const routesObj: MetricsSnapshot['routes'] = {};
    for (const [k, v] of this.routes.entries()) {
      routesObj[k] = { ...v };
    }
    return {
      requestsTotal: this.requestsTotal,
      errorsTotal: this.errorsTotal,
      routes: routesObj,
      modelCallsTotal: this.modelCallsTotal,
      modelFallbacksTotal: this.modelFallbacksTotal,
      totalInputTokens: this.totalInputTokens,
      totalOutputTokens: this.totalOutputTokens,
      ...(this.latestModelSnapshots ? { models: this.latestModelSnapshots } : {}),
    };
  }
}
