'use client';

import type {
  DecisionOutcome,
  EvidenceRecordInput,
  RuleEvaluationResult,
} from '@meero/contracts';
import {
  AlertTriangle,
  CheckCircle2,
  FileCheck2,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import React from 'react';

const DECISION_META: Readonly<
  Record<DecisionOutcome, { label: string; color: string; bg: string; Icon: typeof CheckCircle2 }>
> = {
  approve: {
    label: 'Approved',
    color: 'var(--status-approve)',
    bg: 'var(--status-approve-bg)',
    Icon: CheckCircle2,
  },
  reject: {
    label: 'Rejected',
    color: 'var(--status-reject)',
    bg: 'var(--status-reject-bg)',
    Icon: XCircle,
  },
  request_info: {
    label: 'Info Required',
    color: 'var(--status-pending)',
    bg: 'var(--status-pending-bg)',
    Icon: AlertTriangle,
  },
  escalate: {
    label: 'Escalated',
    color: 'var(--status-escalated)',
    bg: 'var(--status-escalated-bg)',
    Icon: ShieldAlert,
  },
};

export interface DecisionSummaryCardProps {
  decision: DecisionOutcome;
  reasonSummary: string;
  reasonCodes: readonly string[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  policyVersionIds: readonly string[];
  evidenceVersionIds: readonly string[];
  simulated?: boolean;
}

export function DecisionSummaryCard({
  decision,
  reasonSummary,
  reasonCodes,
  riskLevel,
  policyVersionIds,
  evidenceVersionIds,
  simulated = true,
}: DecisionSummaryCardProps): React.ReactElement {
  const meta = DECISION_META[decision];
  const Icon = meta.Icon;

  return (
    <article
      className="rounded-[var(--radius-lg)] border p-4 space-y-3"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
      aria-label={`Decision outcome: ${meta.label}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
          style={{ color: meta.color, backgroundColor: meta.bg }}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {meta.label}
        </span>
        <div className="flex items-center gap-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
          <span className="font-mono uppercase">Risk: {riskLevel}</span>
          {simulated && (
            <span
              className="rounded-full border px-2 py-0.5 font-mono text-[11px]"
              style={{ borderColor: 'var(--border)' }}
            >
              Simulation · no payment sent
            </span>
          )}
        </div>
      </div>

      <p className="text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
        {reasonSummary}
      </p>

      <div className="flex flex-wrap gap-1.5">
        {reasonCodes.map((code) => (
          <span
            key={code}
            className="rounded-[var(--radius-sm)] px-2 py-0.5 font-mono text-[11px]"
            style={{
              backgroundColor: 'var(--surface-elevated)',
              color: 'var(--text-secondary)',
            }}
          >
            {code}
          </span>
        ))}
      </div>

      <div
        className="flex flex-wrap gap-4 border-t pt-2 font-mono text-[11px]"
        style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
      >
        <span>Policies pinned: {policyVersionIds.length}</span>
        <span>Evidence pinned: {evidenceVersionIds.length}</span>
      </div>
    </article>
  );
}

export interface EvidenceVerificationCardProps {
  evidence: EvidenceRecordInput;
}

export function EvidenceVerificationCard({
  evidence,
}: EvidenceVerificationCardProps): React.ReactElement {
  const isBlocked =
    evidence.scanStatus === 'quarantined' || evidence.scanStatus === 'rejected';

  return (
    <div
      className="flex items-start gap-3 rounded-[var(--radius-md)] border p-3"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      <FileCheck2
        className="mt-0.5 h-4 w-4 shrink-0"
        style={{ color: isBlocked ? 'var(--status-reject)' : 'var(--status-info)' }}
        aria-hidden="true"
      />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="truncate text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
            {evidence.label}
          </span>
          <span
            className="rounded-full px-2 py-0.5 font-mono text-[11px]"
            style={{
              backgroundColor: isBlocked ? 'var(--status-reject-bg)' : 'var(--status-info-bg)',
              color: isBlocked ? 'var(--status-reject)' : 'var(--status-info)',
            }}
          >
            {evidence.scanStatus}
          </span>
        </div>
        <p className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
          Source: {evidence.sourceType}
        </p>
      </div>
    </div>
  );
}

export interface PolicyEvaluationCardProps {
  evaluation: RuleEvaluationResult;
}

export function PolicyEvaluationCard({
  evaluation,
}: PolicyEvaluationCardProps): React.ReactElement {
  const isPass = evaluation.outcome === 'pass';
  const isFail = evaluation.outcome === 'fail';
  const color = isPass
    ? 'var(--status-approve)'
    : isFail
      ? 'var(--status-reject)'
      : 'var(--status-pending)';
  const bg = isPass
    ? 'var(--status-approve-bg)'
    : isFail
      ? 'var(--status-reject-bg)'
      : 'var(--status-pending-bg)';

  return (
    <div
      className="rounded-[var(--radius-md)] border p-3 space-y-1.5"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--border)',
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
          <ShieldCheck className="h-3.5 w-3.5" style={{ color }} aria-hidden="true" />
          {evaluation.policyCode} · {evaluation.ruleCode}
        </span>
        <span
          className="rounded-full px-2 py-0.5 font-mono text-[11px] uppercase"
          style={{ color, backgroundColor: bg }}
        >
          {evaluation.outcome}
        </span>
      </div>
      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
        {evaluation.message}
      </p>
    </div>
  );
}

export interface ApprovalActionCardProps {
  status: 'pending' | 'approved' | 'rejected';
  requiredRole: string;
  summary: string;
}

export function ApprovalActionCard({
  status,
  requiredRole,
  summary,
}: ApprovalActionCardProps): React.ReactElement {
  const color =
    status === 'approved'
      ? 'var(--status-approve)'
      : status === 'rejected'
        ? 'var(--status-reject)'
        : 'var(--status-escalated)';
  const bg =
    status === 'approved'
      ? 'var(--status-approve-bg)'
      : status === 'rejected'
        ? 'var(--status-reject-bg)'
        : 'var(--status-escalated-bg)';

  return (
    <div
      className="rounded-[var(--radius-md)] border p-3.5 space-y-1.5"
      style={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
          Human Review ({requiredRole})
        </span>
        <span
          className="rounded-full px-2.5 py-0.5 font-mono text-[11px] uppercase"
          style={{ color, backgroundColor: bg }}
        >
          {status}
        </span>
      </div>
      <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
        {summary}
      </p>
    </div>
  );
}
