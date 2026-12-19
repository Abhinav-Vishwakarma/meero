'use client';

import { useQuery } from '@tanstack/react-query';
import React from 'react';
import { ErrorState, LoadingState, MetricCard, PageHeader } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';

interface MetricsSnapshot {
  totalRequests?: number;
  errorCount?: number;
  modelCalls?: number;
  totalInputTokens?: number;
  totalOutputTokens?: number;
  models?: Array<{
    modelId?: string;
    provider?: string;
    circuitState?: string;
    rpmUsed?: number;
  }>;
}

export default function ModelUsagePage(): React.ReactElement {
  const query = useQuery({
    queryKey: ['metrics', 'snapshot'],
    queryFn: () => apiFetch<MetricsSnapshot>('/api/v1/metrics'),
    refetchInterval: 15_000,
  });

  if (query.isLoading) return <DashboardShell title="Model Usage"><LoadingState /></DashboardShell>;
  if (query.isError) {
    return <DashboardShell title="Model Usage"><ErrorState message="Could not load model usage metrics." /></DashboardShell>;
  }

  const m = query.data ?? {};
  const priorityChain = [
    'gemini-3.5-flash-lite (Primary)',
    'gemini-3.1-flash-lite (Fallback 1)',
    'openai/gpt-oss-120b (Groq Fallback 2)',
    'qwen/qwen3.8-27b (Groq Fallback 3)',
    'openai/gpt-oss-20b (Groq Fallback 4)',
    'gemini-decision-2 (Specialized Advisory)',
    'meta-llama/llama-prompt-guard-2-86m (Prompt Guard)',
  ];

  return (
    <DashboardShell title="Model Gateway & Usage">
      <PageHeader
        title="Model Gateway & Telemetry"
        description="Live Gemini/Groq routing health, Decision 2 usage, and circuit breaker state. Provider keys are never exposed."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <MetricCard label="API Requests" value={m.totalRequests ?? 0} />
        <MetricCard label="Model Calls" value={m.modelCalls ?? 0} />
        <MetricCard label="Input Tokens" value={m.totalInputTokens ?? 0} />
        <MetricCard label="Output Tokens" value={m.totalOutputTokens ?? 0} hint="Decision 2 emits 0 output tokens" />
      </div>

      <div
        className="rounded-[var(--radius-xl)] border p-5 space-y-2"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <h3 className="text-sm font-semibold mb-3" style={{ color: 'var(--text-primary)' }}>
          Configured Routing Chain
        </h3>
        {priorityChain.map((entry, idx) => (
          <div
            key={entry}
            className="flex items-center justify-between rounded-[var(--radius-md)] border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg)' }}
          >
            <span className="font-mono" style={{ color: 'var(--text-primary)' }}>
              {idx + 1}. {entry}
            </span>
            <span style={{ color: 'var(--status-approved)' }}>Configured</span>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
