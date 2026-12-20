'use client';

import { buildJudgeGenerationPrompt, JudgeBulkPayloadSchema, JudgePromptConfigSchema } from '@meero/contracts';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Copy, Download, FileUp, Play, RotateCcw } from 'lucide-react';
import React, { useMemo, useState } from 'react';
import { DeveloperShell } from '@/components/shells';
import { StarField } from '@/components/landing/star-field';
import { ErrorState, LoadingState, PageHeader, StatusBadge } from '@/components/shared-ui';
import { apiFetch } from '@/lib/api-client';

const SUPPORTED_SCENARIOS = [
  ['customer_refund', 'Customer refunds'],
  ['expense_reimbursement', 'Employee expense reimbursements'],
  ['vendor_payment_authorization', 'Vendor payment authorization'],
  ['employee_tenure_eligibility', 'Employee tenure eligibility'],
  ['policy_exception_verification', 'Policy exception verification'],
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
  const [totalCases, setTotalCases] = useState(100);
  const [distribution, setDistribution] = useState({ approve: 35, reject: 35, request_info: 15, escalate: 15 });
  const [scenarios, setScenarios] = useState<string[]>(SUPPORTED_SCENARIOS.map(([value]) => value));
  const [difficulty, setDifficulty] = useState<'basic' | 'intermediate' | 'advanced' | 'mixed'>('mixed');
  const [pairedCaseCount, setPairedCaseCount] = useState(0);
  const [payloadText, setPayloadText] = useState(EXAMPLE);
  const [jobId, setJobId] = useState<string | null>(null);
  const allocated = Object.values(distribution).reduce((sum, value) => sum + value, 0);
  const prompt = useMemo(() => {
    const parsed = JudgePromptConfigSchema.safeParse({ totalCases, distribution, scenarios, difficulty, pairedCaseCount });
    return parsed.success ? buildJudgeGenerationPrompt(parsed.data) : '';
  }, [difficulty, distribution, pairedCaseCount, scenarios, totalCases]);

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
  return <DeveloperShell><div className="relative isolate overflow-hidden"><StarField speed={queueRunning ? 2.4 : 0.35} className="opacity-30" />
    <div className="relative"><PageHeader title="Judge Bulk Evaluation" description="Authenticated, self-contained test cases evaluated through the same isolated challenge evaluator. All actions are simulated." />
    <div className="grid gap-6 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
      <section className="space-y-5 rounded-[var(--radius-xl)] border p-5" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>
        <div><h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>AI Test Generation Prompt Builder</h2><p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>This builds a deterministic prompt locally. It does not call an AI model.</p></div>
        <label className="block text-sm">Total cases <input className="ml-3 w-20 rounded border px-2 py-1" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }} type="number" min={1} max={100} value={totalCases} onChange={(event) => setTotalCases(Math.min(100, Math.max(1, Number.parseInt(event.target.value, 10) || 1)))} /></label>
        <div className="flex flex-wrap gap-2">{[10, 25, 50, 100].map((count) => <button key={count} type="button" className="rounded-full border px-3 py-1 text-xs" style={{ borderColor: 'var(--border)' }} onClick={() => setTotalCases(count)}>{count}</button>)}</div>
        <div><p className="text-sm font-medium">Expected decision distribution · {allocated}/{totalCases}</p><div className="mt-2 grid grid-cols-2 gap-2">{(['approve', 'reject', 'request_info', 'escalate'] as const).map((key) => <label key={key} className="text-xs capitalize">{key.replace('_', ' ')} <input className="ml-1 w-14 rounded border px-1 py-1" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }} type="number" min={0} value={distribution[key]} onChange={(event) => setCount(key, event.target.value)} /></label>)}</div>{allocated !== totalCases && <p className="mt-2 text-xs" style={{ color: 'var(--status-rejected)' }}>Distribution must equal the selected total.</p>}</div>
        <div><p className="text-sm font-medium">Executable scenarios</p><div className="mt-2 space-y-1">{SUPPORTED_SCENARIOS.map(([value, label]) => <label key={value} className="block text-xs"><input type="checkbox" checked={scenarios.includes(value)} onChange={() => toggleScenario(value)} /> <span className="ml-2">{label}</span></label>)}{UNSUPPORTED_SCENARIOS.map((label) => <p key={label} className="text-xs" style={{ color: 'var(--text-muted)' }}>{label} — not executable by the isolated evaluator</p>)}</div></div>
        <label className="block text-sm">Difficulty <select className="ml-2 rounded border px-2 py-1 text-xs" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }} value={difficulty} onChange={(event) => { const next = DIFFICULTIES.find((item) => item === event.target.value); if (next) setDifficulty(next); }}>{DIFFICULTIES.map((item) => <option key={item}>{item}</option>)}</select></label>
        <label className="block text-sm">Paired cases <input className="ml-2 w-16 rounded border px-2 py-1" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }} type="number" min={0} max={50} value={pairedCaseCount} onChange={(event) => setPairedCaseCount(Math.max(0, Number.parseInt(event.target.value, 10) || 0))} /></label>
        <div className="flex flex-wrap gap-2"><button type="button" disabled={!prompt} className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40" style={{ backgroundColor: 'var(--accent-primary)' }} onClick={() => void navigator.clipboard.writeText(prompt)}><Copy className="h-3.5 w-3.5" />Copy prompt</button><button type="button" className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs" style={{ borderColor: 'var(--border)' }} onClick={() => download('meero-judge-prompt.txt', prompt, 'text/plain')}><Download className="h-3.5 w-3.5" />Download</button><button type="button" className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs" style={{ borderColor: 'var(--border)' }} onClick={() => { setTotalCases(100); setDistribution({ approve: 35, reject: 35, request_info: 15, escalate: 15 }); setScenarios(SUPPORTED_SCENARIOS.map(([value]) => value)); setDifficulty('mixed'); setPairedCaseCount(0); }}><RotateCcw className="h-3.5 w-3.5" />Reset</button></div>
        <textarea aria-label="Generated prompt" readOnly value={prompt} className="min-h-52 w-full rounded border p-3 font-mono text-xs" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-secondary)' }} />
      </section>
      <section className="space-y-4 rounded-[var(--radius-xl)] border p-5" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}>
        <div><h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>Bulk payload</h2><p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>Up to 100 independent cases. Expected values stay outside the evaluator input.</p></div>
        <label className="inline-flex cursor-pointer items-center gap-1 rounded-full border px-3 py-1.5 text-xs" style={{ borderColor: 'var(--border)' }}><FileUp className="h-3.5 w-3.5" />Upload JSON<input className="sr-only" type="file" accept="application/json" onChange={(event) => { const file = event.target.files?.[0]; if (file) void file.text().then(setPayloadText); }} /></label>
        <textarea aria-label="Bulk JSON payload" value={payloadText} onChange={(event) => setPayloadText(event.target.value)} className="min-h-96 w-full rounded border p-3 font-mono text-xs leading-5" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }} />
        {clientError ? <p className="text-xs" style={{ color: 'var(--status-rejected)' }}>{clientError}</p> : <p className="text-xs" style={{ color: 'var(--status-approved)' }}>Payload is structurally valid.</p>}
        {(validate.error || start.error) && <ErrorState message={(validate.error ?? start.error)?.message ?? 'Bulk request failed.'} />}
        <div className="flex gap-2"><button type="button" disabled={Boolean(clientError) || validate.isPending} onClick={() => validate.mutate()} className="rounded-full border px-4 py-2 text-xs font-semibold disabled:opacity-40" style={{ borderColor: 'var(--border)' }}>Validate {validate.data ? `(${validate.data.requestCount})` : ''}</button><button type="button" disabled={Boolean(clientError) || start.isPending} onClick={() => start.mutate()} className="inline-flex items-center gap-1 rounded-full px-4 py-2 text-xs font-semibold text-white disabled:opacity-40" style={{ backgroundColor: 'var(--accent-primary)' }}><Play className="h-3.5 w-3.5" />Start evaluation</button></div>
        {job.isLoading ? <LoadingState /> : job.data ? <Results job={job.data} /> : null}
        {job.data ? <div className="flex flex-wrap gap-2"><button type="button" className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs" style={{ borderColor: 'var(--border)' }} onClick={() => download('meero-judge-results.csv', resultsCsv(job.data), 'text/csv')}><Download className="h-3.5 w-3.5" />Export CSV</button><details className="text-xs"><summary className="cursor-pointer rounded-full border px-3 py-1.5" style={{ borderColor: 'var(--border)' }}>Inspect complete JSON</summary><pre className="mt-2 max-h-72 max-w-full overflow-auto whitespace-pre-wrap rounded border p-3" style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}>{JSON.stringify(job.data, null, 2)}</pre></details></div> : null}
      </section>
    </div></div></div>
  </DeveloperShell>;
}

function Results({ job }: { job: BulkJob }): React.ReactElement {
  const accuracyCases = job.cases.filter((item) => item.expected?.decision);
  const passed = accuracyCases.filter((item) => item.pass).length;
  return <div className="space-y-3"><div className="flex flex-wrap gap-3 text-xs" style={{ color: 'var(--text-secondary)' }}><StatusBadge status={job.status} /><span>Total {job.total}</span><span>Queued {job.queued}</span><span>Processing {job.processing}</span><span>Completed {job.completed}</span><span>Failed {job.failed + job.timedOut}</span>{accuracyCases.length > 0 && <span>Accuracy {passed}/{accuracyCases.length}</span>}</div><div className="max-h-96 overflow-auto rounded border" style={{ borderColor: 'var(--border)' }}><table className="w-full text-left text-xs"><thead style={{ color: 'var(--text-secondary)' }}><tr><th className="p-2">Case</th><th className="p-2">Status</th><th className="p-2">Decision</th><th className="p-2">Expected</th><th className="p-2">Time</th></tr></thead><tbody>{job.cases.map((item) => <tr key={item.caseId} className="border-t" style={{ borderColor: 'var(--border)' }}><td className="p-2"><p className="font-mono">{item.caseId}</p><p style={{ color: 'var(--text-muted)' }}>{item.summary}</p></td><td className="p-2">{item.status}</td><td className="p-2">{item.output ? `${item.output.decision} · ${item.output.reason_code}` : item.error ?? '—'}</td><td className="p-2">{item.expected?.decision ? `${item.expected.decision} ${item.pass === undefined ? '' : item.pass ? 'PASS' : 'FAIL'}` : '—'}</td><td className="p-2">{item.latencyMs === undefined ? '—' : `${item.latencyMs} ms`}</td></tr>)}</tbody></table></div><button type="button" className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs" style={{ borderColor: 'var(--border)' }} onClick={() => download('meero-judge-results.json', JSON.stringify(job, null, 2), 'application/json')}><Download className="h-3.5 w-3.5" />Export JSON</button></div>;
}
