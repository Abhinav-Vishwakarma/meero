'use client';

import type { ExecutionEvent } from '@meero/contracts';
import { DecisionSummaryCard } from '@meero/ui';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import React from 'react';
import { AgentActivityTimeline } from '@/components/agent-activity-timeline';
import { ErrorState, LoadingState } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface DecisionDetail {
  id: string;
  outcome: 'approve' | 'reject' | 'request_info' | 'escalate';
  reasonSummary: string;
  reasonCodesJson: string[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  policyVersionIdsJson: string[];
  evidenceVersionIdsJson: string[];
  eventsJson: ExecutionEvent[];
  correlationId: string;
  createdAt: string;
}

export default function DecisionDetailPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const query = useQuery({
    queryKey: queryKeys.decisions.detail('active', id),
    queryFn: () => apiFetch<DecisionDetail>(`/api/v1/decisions/${id}`),
  });

  if (query.isLoading) return <DashboardShell title="Decision"><LoadingState /></DashboardShell>;
  if (query.isError || !query.data) {
    return <DashboardShell title="Decision"><ErrorState message="Decision record not found." /></DashboardShell>;
  }

  const dec = query.data;
  return (
    <DashboardShell title="Decision Detail">
      <div className="space-y-4">
        <Link href="/decisions" className="inline-block text-xs underline" style={{ color: 'var(--accent-primary)' }}>
          ← Back to Decisions
        </Link>
        <DecisionSummaryCard
          decision={dec.outcome}
          reasonSummary={dec.reasonSummary}
          reasonCodes={dec.reasonCodesJson}
          riskLevel={dec.riskLevel}
          policyVersionIds={dec.policyVersionIdsJson}
          evidenceVersionIds={dec.evidenceVersionIdsJson}
          simulated
        />
        {dec.eventsJson.length > 0 && <AgentActivityTimeline events={dec.eventsJson} defaultExpanded />}
      </div>
    </DashboardShell>
  );
}
