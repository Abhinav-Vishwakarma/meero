'use client';

import { buildJudgeGenerationPrompt, JudgeBulkPayloadSchema, JudgePromptConfigSchema } from '@meero/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Check, CheckCircle2, Copy, Download, FileUp, Play, RotateCcw, Sparkles, XCircle } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { StarField } from '@/components/landing/star-field';
import { ErrorState, LoadingState, PageHeader, StatusBadge } from '@/components/shared-ui';
import { DeveloperShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';

const SUPPORTED_SCENARIOS = [
  ['customer_refund', 'Customer refunds'],
  ['expense_reimbursement', 'Employee expenses'],
  ['vendor_payment_authorization', 'Vendor payments'],
  ['employee_tenure_eligibility', 'Tenure eligibility'],
  ['policy_exception_verification', 'Policy exceptions'],
] as const;

const UNSUPPORTED_SCENARIOS = ['Leave approval', 'IT access authorization', 'Manager authorization verification'];
const DIFFICULTIES = ['basic', 'intermediate', 'advanced', 'mixed'] as const;

const EXAMPLE = JSON.stringify({
  cases: [{
    request: {
      requestId: '10000000-0000-4000-8000-000000000001',
      organizationId: '20000000-0000-4000-8000-000000000001', category: 'refund', actionType: 'issue_refund', targetResource: 'CUST-1001',
      money: { amountMinor: 500000, currencyCode: 'INR' }, requesterMessage: 'Please refund my eligible purchase.', claims: [],
      evidence: [{ versionId: '30000000-0000-4000-8000-000000000001', sourceType: 'system_ledger', scanStatus: 'verified', label: 'Verified transaction', facts: { amountMinor: 500000, currencyCode: 'INR', receiptPresent: true } }],
      policies: [{ policyVersionId: '40000000-0000-4000-8000-000000000001', policyCode: 'REF-14D', category: 'refund', status: 'active', effectiveFrom: '2026-01-01T00:00:00.000Z', maxAmountMinor: 500000, currencyCode: 'INR', requiresReceipt: true, requiredEvidenceTypes: ['system_ledger'], maxDaysSinceTransaction: 14 }],
      exceptions: [], transactionDate: '2026-12-10T00:00:00.000Z', evaluatedAt: '2026-12-20T00:00:00.000Z', beneficiaryId: 'CUST-1001', exceptionRegisterStatus: 'available',
    }, expected: { decision: 'approve' },
  }],
}, null, 2);

interface BulkJob {
  id: string; status: string; total: number; queued: number; processing: number; completed: number; failed: number; timedOut: number; remaining: number;
  cases: Array<{ caseId: string; summary: string; request: unknown; status: string; output?: { decision: string; reason_code: string; evidence_ids: string[]; missing_fields: string[]; explanation: string }; expected?: { decision?: string }; pass?: boolean; latencyMs?: number; error?: string }>;
}

function download(name: string, text: string, type: string): void {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = name; document.body.appendChild(anchor); anchor.click(); anchor.remove(); URL.revokeObjectURL(url);
}

function resultsCsv(job: BulkJob): string {
  const quote = (value: string): string => `"${value.replaceAll('"', '""')}"`;
  const header = ['case_id', 'summary', 'status', 'decision', 'reason_code', 'evidence_ids', 'missing_fields', 'explanation', 'expected_decision', 'pass', 'latency_ms', 'error'];
  const rows = job.cases.map((item) => [item.caseId, item.summary, item.status, item.output?.decision ?? '', item.output?.reason_code ?? '', (item.output?.evidence_ids ?? []).join('|'), (item.output?.missing_fields ?? []).join('|'), item.output?.explanation ?? '', item.expected?.decision ?? '', item.pass === undefined ? '' : String(item.pass), item.latencyMs === undefined ? '' : String(item.latencyMs), item.error ?? '']);
  return [header, ...rows].map((row) => row.map(quote).join(',')).join('\n');
}

export default function JudgeBulkPage(): React.ReactElement {
  const [totalCases, setTotalCases] = useState(10);
  const [distribution, setDistribution] = useState({ approve: 4, reject: 4, request_info: 1, escalate: 1 });
  const [scenarios, setScenarios] = useState<string[]>(SUPPORTED_SCENARIOS.map(([value]) => value));
  const [difficulty, setDifficulty] = useState<'basic' | 'intermediate' | 'advanced' | 'mixed'>('mixed');
  const [pairedCaseCount, setPairedCaseCount] = useState(2);
  const [payloadText, setPayloadText] = useState(EXAMPLE);
  const [jobId, setJobId] = useState<string | null>(null);
  const [copiedPrompt, setCopiedPrompt] = useState(false);

  const allocated = Object.values(distribution).reduce((sum, value) => sum + value, 0);
  const prompt = useMemo(() => {
    const parsed = JudgePromptConfigSchema.safeParse({ totalCases, distribution, scenarios, difficulty, pairedCaseCount });
    return parsed.success ? buildJudgeGenerationPrompt(parsed.data) : '';
  }, [difficulty, distribution, pairedCaseCount, scenarios, totalCases]);

  const applyPresetTotal = (count: number): void => {
    const approve = Math.round(count * 0.35);
    const reject = Math.round(count * 0.35);
    const request_info = Math.round(count * 0.15);
    const escalate = Math.max(0, count - approve - reject - request_info);
    setTotalCases(count);
    setDistribution({ approve, reject, request_info, escalate });
  };

  const handleCopyPrompt = async (): Promise<void> => {
    if (!prompt) return;
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = prompt;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    setCopiedPrompt(true);
    window.setTimeout(() => setCopiedPrompt(false), 1800);
  };

  const validate = useMutation({ mutationFn: () => apiFetch<{ valid: boolean; requestCount: number }>('/api/v1/judge/bulk/validate', { method: 'POST', body: JSON.parse(payloadText) }) });
  const start = useMutation({ mutationFn: () => apiFetch<BulkJob>('/api/v1/judge/bulk/evaluate', { method: 'POST', body: JSON.parse(payloadText) }), onSuccess: (job) => setJobId(job.id) });
  const job = useQuery({ queryKey: ['judge-bulk', jobId], queryFn: () => apiFetch<BulkJob>(`/api/v1/judge/bulk/${jobId ?? ''}`), enabled: Boolean(jobId), refetchInterval: (query) => query.state.data?.status === 'completed' || query.state.data?.status === 'failed' ? false : 1000 });

  const setCount = (key: keyof typeof distribution, raw: string): void => setDistribution((current) => ({ ...current, [key]: Math.max(0, Number.parseInt(raw, 10) || 0) }));
  const toggleScenario = (value: string): void => setScenarios((current) => current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  const parseError = (): string | null => {
    try { JudgeBulkPayloadSchema.parse(JSON.parse(payloadText)); return null; } catch (error: unknown) { return error instanceof Error ? error.message : 'Invalid JSON payload.'; }
  };
  const clientError = parseError();
  const queueRunning = job.data?.status === 'queued' || job.data?.status === 'processing';

  return (
    <DeveloperShell>
      <div className="relative isolate overflow-hidden rounded-3xl">
        <StarField speed={queueRunning ? 2.4 : 0.3} className="opacity-25" />
        <div className="relative space-y-6">
          <PageHeader
            title="Judge Bulk Evaluation"
            backHref="/assistant"
            backLabel="Back to Assistant"
            description="Generate self-contained JSON test suites locally and evaluate them through Meero's isolated deterministic engine."
          />

          <div className="grid gap-6 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
            {/* Left: Prompt Builder */}
            <section className="space-y-5 rounded-2xl border p-6 backdrop-blur-xl" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                    <Sparkles className="h-4 w-4" style={{ color: 'var(--accent-primary)' }} />
                    AI Test Generation Prompt Builder
                  </h2>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Built deterministically in your browser — 0 AI calls.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { applyPresetTotal(100); setScenarios(SUPPORTED_SCENARIOS.map(([value]) => value)); setDifficulty('mixed'); setPairedCaseCount(0); }}
                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-medium hover:bg-[var(--surface-hover)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              </div>

              {/* Total Cases + Presets */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Total cases</span>
                  <input
                    className="w-20 rounded-xl border px-3 py-1.5 text-center font-mono text-xs"
                    style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
                    type="number"
                    min={1}
                    max={100}
                    value={totalCases}
                    onChange={(event) => setTotalCases(Math.min(100, Math.max(1, Number.parseInt(event.target.value, 10) || 1)))}
                  />
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[10, 25, 50, 100].map((count) => {
                    const active = totalCases === count;
                    return (
                      <button
                        key={count}
                        type="button"
                        onClick={() => applyPresetTotal(count)}
                        className="rounded-xl border py-1.5 text-xs font-semibold transition-all"
                        style={{
                          borderColor: active ? 'var(--accent-primary)' : 'var(--border)',
                          backgroundColor: active ? 'var(--surface-elevated)' : 'transparent',
                          color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        }}
                      >
                        {count}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Expected Distribution */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>Expected decision distribution</span>
                  <span
                    className="font-mono text-[11px] font-semibold"
                    style={{ color: allocated === totalCases ? 'var(--status-approved)' : 'var(--status-rejected)' }}
                  >
                    {allocated} / {totalCases}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {([
                    ['approve', 'Approve', 'var(--status-approved)'],
                    ['reject', 'Reject', 'var(--status-rejected)'],
                    ['request_info', 'Info', 'var(--status-warning)'],
                    ['escalate', 'Escalate', 'var(--status-escalated)'],
                  ] as const).map(([key, label, color]) => (
                    <label
                      key={key}
                      className="flex flex-col gap-1 rounded-xl border p-2.5 text-[11px]"
                      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
                    >
                      <span className="font-medium" style={{ color }}>{label}</span>
                      <input
                        type="number"
                        min={0}
                        value={distribution[key]}
                        onChange={(event) => setCount(key, event.target.value)}
                        className="w-full bg-transparent font-mono text-sm font-semibold focus:outline-none"
                        style={{ color: 'var(--text-primary)' }}
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Executable Scenarios */}
              <div className="space-y-2">
                <p className="text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>Executable scenarios</p>
                <div className="flex flex-wrap gap-2">
                  {SUPPORTED_SCENARIOS.map(([value, label]) => {
                    const checked = scenarios.includes(value);
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => toggleScenario(value)}
                        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                        style={{
                          borderColor: checked ? 'var(--accent-primary)' : 'var(--border)',
                          backgroundColor: checked ? 'var(--surface-elevated)' : 'transparent',
                          color: checked ? 'var(--text-primary)' : 'var(--text-muted)',
                        }}
                      >
                        <Check className={`h-3 w-3 ${checked ? 'opacity-100' : 'opacity-25'}`} />
                        {label}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Not in isolated evaluator: {UNSUPPORTED_SCENARIOS.join(' · ')}
                </p>
              </div>

              {/* Difficulty + Paired Cases */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5 rounded-xl border p-3" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
                  <label className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    <span>Difficulty</span>
                    <select
                      value={difficulty}
                      onChange={(event) => { const next = DIFFICULTIES.find((item) => item === event.target.value); if (next) setDifficulty(next); }}
                      className="rounded-lg border px-2 py-1 text-xs font-normal"
                      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                    >
                      {DIFFICULTIES.map((item) => <option key={item}>{item}</option>)}
                    </select>
                  </label>
                  <p className="text-[10px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                    <strong>basic:</strong> clear pass/fail · <strong>intermediate:</strong> missing receipts · <strong>advanced:</strong> deception &amp; conflicts · <strong>mixed:</strong> all levels.
                  </p>
                </div>

                <div className="space-y-1.5 rounded-xl border p-3" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
                  <label className="flex items-center justify-between text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                    <span>Paired cases</span>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={pairedCaseCount}
                      onChange={(event) => setPairedCaseCount(Math.max(0, Number.parseInt(event.target.value, 10) || 0))}
                      className="w-16 rounded-lg border px-2 py-1 text-center font-mono text-xs"
                      style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
                    />
                  </label>
                  <p className="text-[10px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                    Same wording, different verified facts (e.g., Day-21 reject vs approve with waiver).
                  </p>
                </div>
              </div>

              {/* Copy / Download */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!prompt}
                  onClick={() => void handleCopyPrompt()}
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white transition-transform hover:scale-[1.02] disabled:opacity-40"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  {copiedPrompt ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copiedPrompt ? 'Copied!' : 'Copy prompt'}
                </button>
                <button
                  type="button"
                  onClick={() => download('meero-judge-prompt.txt', prompt, 'text/plain')}
                  className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium hover:bg-[var(--surface-hover)]"
                  style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
                >
                  <Download className="h-3.5 w-3.5" /> Download .txt
                </button>
              </div>

              <textarea
                aria-label="Generated prompt"
                readOnly
                value={prompt}
                className="min-h-48 w-full rounded-xl border p-3.5 font-mono text-[11px] leading-relaxed"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-secondary)' }}
              />
            </section>

            {/* Right: Payload & Live Evaluation Results */}
            <section className="flex flex-col space-y-4 rounded-2xl border p-6 backdrop-blur-xl" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Bulk JSON Payload</h2>
                  <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Up to 100 independent cases. Expected outcomes are never passed to the engine.
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--surface-hover)]" style={{ borderColor: 'var(--border)' }}>
                  <FileUp className="h-3.5 w-3.5" /> Upload JSON
                  <input className="sr-only" type="file" accept="application/json" onChange={(event) => { const file = event.target.files?.[0]; if (file) void file.text().then(setPayloadText); }} />
                </label>
              </div>

              <textarea
                aria-label="Bulk JSON payload"
                value={payloadText}
                onChange={(event) => setPayloadText(event.target.value)}
                className="min-h-[340px] flex-1 w-full rounded-xl border p-3.5 font-mono text-xs leading-5"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                {clientError ? (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--status-rejected)' }}>
                    <XCircle className="h-3.5 w-3.5" /> {clientError}
                  </p>
                ) : (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium" style={{ color: 'var(--status-approved)' }}>
                    <CheckCircle2 className="h-3.5 w-3.5" /> Payload is structurally valid.
                  </p>
                )}

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={Boolean(clientError) || validate.isPending}
                    onClick={() => validate.mutate()}
                    className="rounded-full border px-4 py-2 text-xs font-semibold hover:bg-[var(--surface-hover)] disabled:opacity-40"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    Validate {validate.data ? `(${validate.data.requestCount})` : ''}
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(clientError) || start.isPending}
                    onClick={() => start.mutate()}
                    className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white transition-transform hover:scale-[1.02] disabled:opacity-40"
                    style={{ backgroundColor: 'var(--accent-primary)' }}
                  >
                    <Play className="h-3.5 w-3.5" /> Start evaluation
                  </button>
                </div>
              </div>

              {(validate.error || start.error) && <ErrorState message={(validate.error ?? start.error)?.message ?? 'Bulk request failed.'} />}
              {job.isLoading ? <LoadingState /> : job.data ? <Results job={job.data} /> : null}
              {job.data && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--surface-hover)]"
                    style={{ borderColor: 'var(--border)' }}
                    onClick={() => download('meero-judge-results.csv', resultsCsv(job.data), 'text/csv')}
                  >
                    <Download className="h-3.5 w-3.5" /> Export CSV
                  </button>
                  <details className="text-xs">
                    <summary className="cursor-pointer rounded-full border px-3.5 py-1.5" style={{ borderColor: 'var(--border)' }}>
                      Inspect JSON
                    </summary>
                    <pre className="mt-2 max-h-64 overflow-auto rounded-xl border p-3 font-mono text-[11px]" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
                      {JSON.stringify(job.data, null, 2)}
                    </pre>
                  </details>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </DeveloperShell>
  );
}

function Results({ job }: { job: BulkJob }): React.ReactElement {
  const accuracyCases = job.cases.filter((item) => item.expected?.decision);
  const passed = accuracyCases.filter((item) => item.pass).length;
  const donePct = job.total > 0 ? Math.round(((job.completed + job.failed + job.timedOut) / job.total) * 100) : 0;

  return (
    <div className="space-y-3 rounded-xl border p-4" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <StatusBadge status={job.status} />
          <span className="font-mono">{donePct}%</span>
          <span style={{ color: 'var(--text-secondary)' }}>Completed {job.completed}/{job.total}</span>
          {job.failed + job.timedOut > 0 && <span style={{ color: 'var(--status-rejected)' }}>Failed {job.failed + job.timedOut}</span>}
        </div>
        {accuracyCases.length > 0 && (
          <span className="rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold" style={{ backgroundColor: 'var(--status-approved-bg)', color: 'var(--status-approved)' }}>
            Accuracy {passed}/{accuracyCases.length}
          </span>
        )}
      </div>

      {/* Smooth Progress Bar */}
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${donePct}%`, backgroundColor: 'var(--accent-primary)' }}
        />
      </div>

      <div className="max-h-72 overflow-auto rounded-lg border" style={{ borderColor: 'var(--border)' }}>
        <table className="w-full text-left text-xs">
          <thead className="sticky top-0 text-[10px] uppercase tracking-wider" style={{ backgroundColor: 'var(--surface-elevated)', color: 'var(--text-secondary)' }}>
            <tr>
              <th className="p-2.5">Case</th>
              <th className="p-2.5">Decision</th>
              <th className="p-2.5">Expected</th>
              <th className="p-2.5">Latency</th>
            </tr>
          </thead>
          <tbody>
            {job.cases.map((item) => (
              <tr key={item.caseId} className="border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <td className="p-2.5">
                  <p className="font-mono text-[11px]">{item.caseId.slice(0, 13)}…</p>
                  <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>{item.summary}</p>
                </td>
                <td className="p-2.5">
                  {item.output ? <StatusBadge status={item.output.decision} /> : <span className="opacity-60">{item.status}</span>}
                </td>
                <td className="p-2.5 font-mono text-[11px]">
                  {item.expected?.decision ? (
                    <span style={{ color: item.pass ? 'var(--status-approved)' : item.pass === false ? 'var(--status-rejected)' : 'var(--text-secondary)' }}>
                      {item.expected.decision} {item.pass === undefined ? '' : item.pass ? 'PASS' : 'FAIL'}
                    </span>
                  ) : '—'}
                </td>
                <td className="p-2.5 font-mono text-[11px]">
                  {item.latencyMs === undefined ? '—' : `${item.latencyMs} ms`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium hover:bg-[var(--surface-hover)]"
        style={{ borderColor: 'var(--border)' }}
        onClick={() => download('meero-judge-results.json', JSON.stringify(job, null, 2), 'application/json')}
      >
        <Download className="h-3.5 w-3.5" /> Export JSON
      </button>
    </div>
  );
}
