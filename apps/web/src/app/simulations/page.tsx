'use client';

import type { DecisionEvaluationOutput } from '@meero/contracts';
import { DecisionSummaryCard } from '@meero/ui';
import { useMutation, useQuery } from '@tanstack/react-query';
import React, { useState } from 'react';
import { ErrorState, LoadingState, PageHeader } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface Scenario {
  id: string;
  title: string;
  category: 'expense' | 'refund' | 'purchase';
  amountMinor: number;
  policyMaxMinor: number;
  requiresReceipt: boolean;
  baselineMessage: string;
  baselineHasReceipt: boolean;
  variantHasReceipt: boolean;
  baselineHasException: boolean;
  variantHasException: boolean;
  baselineConflict: boolean;
  variantConflict: boolean;
}

interface SimResponse {
  simulated: boolean;
  outcomeChanged: boolean;
  baseline: DecisionEvaluationOutput;
  variant: DecisionEvaluationOutput;
  diffs: Array<{ fact: string; baseline: boolean; variant: boolean }>;
}

export default function SimulationsPage(): React.ReactElement {
  const [result, setResult] = useState<SimResponse | null>(null);
  const query = useQuery({
    queryKey: queryKeys.simulations.scenarios(),
    queryFn: () => apiFetch<{ items: Scenario[] }>('/api/v1/simulations/scenarios'),
  });

  const runMutation = useMutation({
    mutationFn: (sc: Scenario) =>
      apiFetch<SimResponse>('/api/v1/simulations/run', {
        method: 'POST',
        body: {
          scenarioId: sc.id,
          category: sc.category,
          amountMinor: sc.amountMinor,
          currencyCode: 'USD',
          policyMaxMinor: sc.policyMaxMinor,
          requiresReceipt: sc.requiresReceipt,
          baselineMessage: sc.baselineMessage,
          baselineHasReceipt: sc.baselineHasReceipt,
          variantHasReceipt: sc.variantHasReceipt,
          baselineHasException: sc.baselineHasException,
          variantHasException: sc.variantHasException,
          baselineConflict: sc.baselineConflict,
          variantConflict: sc.variantConflict,
        },
      }),
    onSuccess: (res) => setResult(res),
  });

  return (
    <DashboardShell title="Simulation Lab">
      <PageHeader
        title="Paired-Case Simulation Lab"
        description="Run live paired-case comparisons directly against Meero's deterministic decision engine. Change one verified fact and observe the exact decision diff."
      />

      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message="Failed to load simulation scenarios." />
      ) : (
        <div className="space-y-6">
          <div className="grid gap-3 md:grid-cols-2">
            {(query.data?.items ?? []).map((sc) => (
              <div
                key={sc.id}
                className="rounded-[var(--radius-lg)] border p-4 space-y-2"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
              >
                <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {sc.title}
                </h3>
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {sc.baselineMessage}
                </p>
                <button
                  type="button"
                  onClick={() => runMutation.mutate(sc)}
                  disabled={runMutation.isPending}
                  className="rounded-full px-4 py-1.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  Run Paired Comparison
                </button>
              </div>
            ))}
          </div>

          {result && (
            <div className="space-y-4">
              <div
                className="rounded-[var(--radius-md)] border px-4 py-2 text-xs font-semibold"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: result.outcomeChanged
                    ? 'var(--status-approved-bg)'
                    : 'var(--surface-elevated)',
                  color: result.outcomeChanged ? 'var(--status-approved)' : 'var(--text-primary)',
                }}
              >
                {result.outcomeChanged
                  ? `Outcome changed (${result.baseline.decision} → ${result.variant.decision}) due to: ${result.diffs.map((d) => d.fact).join(', ')}`
                  : `Outcome unchanged (${result.baseline.decision})`}
              </div>
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
                    Baseline Case
                  </p>
                  <DecisionSummaryCard
                    decision={result.baseline.decision}
                    reasonSummary={result.baseline.reasonSummary}
                    reasonCodes={result.baseline.reasonCodes}
                    riskLevel={result.baseline.riskLevel}
                    policyVersionIds={result.baseline.policyVersionIds}
                    evidenceVersionIds={result.baseline.evidenceVersionIds}
                    simulated
                  />
                </div>
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
                    Variant Case (One Fact Changed)
                  </p>
                  <DecisionSummaryCard
                    decision={result.variant.decision}
                    reasonSummary={result.variant.reasonSummary}
                    reasonCodes={result.variant.reasonCodes}
                    riskLevel={result.variant.riskLevel}
                    policyVersionIds={result.variant.policyVersionIds}
                    evidenceVersionIds={result.variant.evidenceVersionIds}
                    simulated
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
