'use client';

import type { ExecutionEvent } from '@meero/contracts';
import { DecisionSummaryCard } from '@meero/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import React, { useState } from 'react';
import { AgentActivityTimeline } from '@/components/agent-activity-timeline';
import { ErrorState, LoadingState, PageHeader, StatusBadge, formatMoney } from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface RequestDetail {
  id: string;
  title: string;
  description: string;
  category: string;
  amountMinor: number;
  currencyCode: string;
  status: string;
  decisions: Array<{
    id: string;
    outcome: 'approve' | 'reject' | 'request_info' | 'escalate';
    reasonSummary: string;
    reasonCodesJson: string[];
    riskLevel: 'low' | 'medium' | 'high' | 'critical';
    policyVersionIdsJson: string[];
    evidenceVersionIdsJson: string[];
    eventsJson: ExecutionEvent[];
    createdAt: string;
  }>;
}

export default function RequestDetailPage(): React.ReactElement {
  const { id } = useParams<{ id: string }>();
  const qc = useQueryClient();
  const [followUp, setFollowUp] = useState('');

  const query = useQuery({
    queryKey: queryKeys.requests.detail(id),
    queryFn: () => apiFetch<RequestDetail>(`/api/v1/requests/${id}`),
  });

  const resubmitMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/v1/requests/${id}/resubmit`, {
        method: 'POST',
        body: { message: followUp },
      }),
    onSuccess: () => {
      setFollowUp('');
      void qc.invalidateQueries({ queryKey: queryKeys.requests.detail(id) });
      void qc.invalidateQueries({ queryKey: queryKeys.requests.all() });
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: () => apiFetch(`/api/v1/requests/${id}/withdraw`, { method: 'POST' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.requests.detail(id) }),
  });

  if (query.isLoading) return <DashboardShell title="Request Detail"><LoadingState /></DashboardShell>;
  if (query.isError || !query.data) {
    return <DashboardShell title="Request Detail"><ErrorState message="Request not found." /></DashboardShell>;
  }

  const reqData = query.data;
  const latestDec = reqData.decisions[0];

  return (
    <DashboardShell title={`Request · ${reqData.title}`}>
      <PageHeader
        title={reqData.title}
        description={`${reqData.category} · ${formatMoney(reqData.amountMinor, reqData.currencyCode)}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={reqData.status} />
            {reqData.status !== 'withdrawn' && (
              <button
                type="button"
                onClick={() => withdrawMutation.mutate()}
                className="rounded-full border px-3 py-1 text-xs font-medium"
                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
              >
                Withdraw
              </button>
            )}
          </div>
        }
      />

      <div className="space-y-5">
        <Link href="/requests" className="inline-block text-xs underline" style={{ color: 'var(--accent-primary)' }}>
          ← Back to Requests
        </Link>

        <div
          className="rounded-[var(--radius-lg)] border p-4 text-sm"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}
        >
          {reqData.description}
        </div>

        {latestDec && (
          <>
            <DecisionSummaryCard
              decision={latestDec.outcome}
              reasonSummary={latestDec.reasonSummary}
              reasonCodes={latestDec.reasonCodesJson}
              riskLevel={latestDec.riskLevel}
              policyVersionIds={latestDec.policyVersionIdsJson}
              evidenceVersionIds={latestDec.evidenceVersionIdsJson}
              simulated
            />
            {latestDec.eventsJson.length > 0 && (
              <AgentActivityTimeline events={latestDec.eventsJson} defaultExpanded />
            )}
          </>
        )}

        <div
          className="rounded-[var(--radius-lg)] border p-4 space-y-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Supply Missing Information &amp; Re-evaluate
          </h3>
          <textarea
            rows={2}
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
            placeholder="Add clarification or context for re-evaluation…"
            className="w-full rounded-[var(--radius-md)] border px-3 py-2 text-xs"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
          />
          <button
            type="button"
            disabled={!followUp.trim() || resubmitMutation.isPending}
            onClick={() => resubmitMutation.mutate()}
            className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            Submit Follow-up &amp; Re-evaluate
          </button>
        </div>
      </div>
    </DashboardShell>
  );
}
