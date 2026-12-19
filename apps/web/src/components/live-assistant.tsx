'use client';

import type {
  AdvisoryDecisionSignals,
  AssistantResponseType,
  DecisionEvaluationOutput,
  ExecutionEvent,
  KnowledgeCitation,
  KnowledgeConflict,
  KnowledgeRetrievalMode,
} from '@meero/contracts';
import { DecisionSummaryCard, MeeroLogo, PolicyEvaluationCard } from '@meero/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  FileText,
  Paperclip,
  Plus,
  Send,
  Square,
  X,
} from 'lucide-react';
import Link from 'next/link';
import React, { useRef, useState } from 'react';
import { AgentActivityTimeline } from '@/components/agent-activity-timeline';
import { ApiClientError, apiFetch, apiUpload } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface ConversationRow {
  id: string;
  title: string;
  pinned: boolean;
  updatedAt: string;
}

interface MessageRow {
  id: string;
  role: string;
  content: string;
  partsJson?: {
    responseType?: AssistantResponseType;
    citations?: KnowledgeCitation[];
    conflict?: KnowledgeConflict | null;
    retrievalMode?: KnowledgeRetrievalMode;
    decision?: DecisionEvaluationOutput;
    events?: ExecutionEvent[];
    advisorySignals?: AdvisoryDecisionSignals;
  };
  requestId?: string | null;
  decisionId?: string | null;
  createdAt: string;
}

interface ConversationDetail extends ConversationRow {
  messages: MessageRow[];
}

interface UploadedEvidenceRef {
  id: string;
  name: string;
  status: string;
}

const SUGGESTIONS = [
  'What is our auto-approve expense limit and receipt requirement?',
  'Who approves customer refunds above $500?',
  'Please reimburse my $185.00 rail ticket for the client visit.',
  'Customer requests an $850.00 refund claiming the VP verbally approved it.',
];

export function LiveAssistant({ initialConversationId }: { initialConversationId?: string }): React.ReactElement {
  const qc = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [activeConvId, setActiveConvId] = useState<string | null>(initialConversationId ?? null);
  const [draft, setDraft] = useState('');
  const [category, setCategory] = useState<'expense' | 'refund' | 'purchase'>('expense');
  const [amountInput, setAmountInput] = useState('');
  const [uploadedEvidence, setUploadedEvidence] = useState<UploadedEvidenceRef[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<{ message: string; correlationId?: string } | null>(null);

  const convListQuery = useQuery({
    queryKey: queryKeys.conversations.all(),
    queryFn: () => apiFetch<{ items: ConversationRow[] }>('/api/v1/conversations'),
  });

  const convDetailQuery = useQuery({
    queryKey: queryKeys.conversations.detail(activeConvId ?? 'none'),
    queryFn: () => apiFetch<ConversationDetail>(`/api/v1/conversations/${activeConvId}`),
    enabled: Boolean(activeConvId),
  });

  const createConvMutation = useMutation({
    mutationFn: () => apiFetch<ConversationRow>('/api/v1/conversations', { method: 'POST', body: {} }),
    onSuccess: (conv) => {
      setActiveConvId(conv.id);
      void qc.invalidateQueries({ queryKey: queryKeys.conversations.all() });
    },
  });

  const sendMutation = useMutation({
    mutationFn: async (payload: { content: string; amountMinor?: number; evidenceItemIds: string[] }) => {
      let convId = activeConvId;
      if (!convId) {
        const created = await apiFetch<ConversationRow>('/api/v1/conversations', {
          method: 'POST',
          body: { title: payload.content.slice(0, 72) },
        });
        convId = created.id;
        setActiveConvId(convId);
      }
      abortRef.current = new AbortController();
      return apiFetch<DecisionEvaluationOutput & { runId: string; decisionId?: string; events: ExecutionEvent[] }>(
        `/api/v1/conversations/${convId}/messages`,
        {
          method: 'POST',
          body: {
            content: payload.content,
            category,
            ...(payload.amountMinor !== undefined ? { amountMinor: payload.amountMinor } : {}),
            evidenceItemIds: payload.evidenceItemIds,
          },
          signal: abortRef.current.signal,
        },
      );
    },
    onSuccess: () => {
      setDraft('');
      setAmountInput('');
      setUploadedEvidence([]);
      setSubmitError(null);
      void qc.invalidateQueries({ queryKey: queryKeys.conversations.all() });
      if (activeConvId) {
        void qc.invalidateQueries({ queryKey: queryKeys.conversations.detail(activeConvId) });
      }
      void qc.invalidateQueries({ queryKey: queryKeys.requests.all() });
      void qc.invalidateQueries({ queryKey: queryKeys.approvals.all() });
      void qc.invalidateQueries({ queryKey: queryKeys.analytics.overview() });
    },
    onError: (err: unknown) => {
      if (err instanceof Error && err.name === 'AbortError') return;
      if (err instanceof ApiClientError) {
        setSubmitError({ message: err.message, ...(err.correlationId ? { correlationId: err.correlationId } : {}) });
      } else {
        setSubmitError({ message: err instanceof Error ? err.message : 'Request failed.' });
      }
    },
  });

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploadError(null);
    setUploading(true);
    try {
      for (const file of files) {
        if (file.size > 10 * 1024 * 1024) {
          throw new Error(`${file.name} exceeds 10 MB limit.`);
        }
        const formData = new FormData();
        formData.append('file', file);
        formData.append('label', file.name);
        const created = await apiUpload<{ id: string; status: string }>('/api/v1/evidence', formData);
        setUploadedEvidence((prev) => [...prev, { id: created.id, name: file.name, status: created.status }]);
      }
      void qc.invalidateQueries({ queryKey: queryKeys.evidence.all() });
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'File upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSend = () => {
    const text = draft.trim();
    if (!text || sendMutation.isPending) return;
    const parsedAmount = amountInput.trim()
      ? Math.round(Number.parseFloat(amountInput) * 100)
      : undefined;
    sendMutation.mutate({
      content: text,
      ...(parsedAmount !== undefined && Number.isFinite(parsedAmount) && parsedAmount >= 0
        ? { amountMinor: parsedAmount }
        : {}),
      evidenceItemIds: uploadedEvidence.map((e) => e.id),
    });
  };

  const msgs = convDetailQuery.data?.messages ?? [];

  return (
    <div className="flex h-[calc(100vh-3rem)] min-h-0">
      {/* Persistent Conversations Rail */}
      <aside
        className="hidden lg:flex w-64 shrink-0 flex-col border-r"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <div className="p-3 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
          <button
            type="button"
            onClick={() => {
              setActiveConvId(null);
              createConvMutation.mutate();
            }}
            className="meero-focus-ring flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-md)] px-3 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            New Conversation
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {(convListQuery.data?.items ?? []).map((conv) => (
            <button
              key={conv.id}
              type="button"
              onClick={() => setActiveConvId(conv.id)}
              className="w-full rounded-[var(--radius-md)] px-2.5 py-2 text-left text-xs transition-colors hover:bg-[var(--surface-hover)] truncate"
              style={{
                backgroundColor: activeConvId === conv.id ? 'var(--surface-elevated)' : 'transparent',
                color: activeConvId === conv.id ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              {conv.title}
            </button>
          ))}
        </div>
      </aside>

      {/* Main Chat Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-4 py-6">
          <div className="mx-auto max-w-3xl space-y-5">
            {msgs.length === 0 ? (
              <div className="py-12 text-center space-y-5">
                <div className="inline-flex justify-center">
                  <MeeroLogo size={48} showWordmark={false} animated />
                </div>
                <div className="space-y-2">
                  <h2 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                    Verify before you act.
                  </h2>
                  <p className="mx-auto max-w-md text-sm" style={{ color: 'var(--text-secondary)' }}>
                    Submit a request with supporting evidence. Meero evaluates your organization&apos;s active
                    published policies and persists every decision.
                  </p>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 text-left max-w-2xl mx-auto">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setDraft(s)}
                      className="rounded-[var(--radius-lg)] border p-3 text-xs leading-relaxed transition-colors hover:bg-[var(--surface-hover)]"
                      style={{
                        borderColor: 'var(--border)',
                        backgroundColor: 'var(--surface)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              msgs.map((msg) => (
                <div
                  key={msg.id}
                  className={msg.role === 'user' ? 'flex justify-end' : 'space-y-3'}
                >
                  {msg.role === 'user' ? (
                    <div
                      className="max-w-[85%] rounded-2xl px-4 py-2.5 text-sm text-white"
                      style={{ backgroundColor: 'var(--accent-primary)' }}
                    >
                      {msg.content}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {msg.partsJson?.decision ? (
                        <>
                          <DecisionSummaryCard
                            decision={msg.partsJson.decision.decision}
                            reasonSummary={msg.partsJson.decision.reasonSummary}
                            reasonCodes={msg.partsJson.decision.reasonCodes}
                            riskLevel={msg.partsJson.decision.riskLevel}
                            policyVersionIds={msg.partsJson.decision.policyVersionIds}
                            evidenceVersionIds={msg.partsJson.decision.evidenceVersionIds}
                            simulated={msg.partsJson.decision.simulatedAction.simulated}
                          />
                          {msg.partsJson.events && msg.partsJson.events.length > 0 && (
                            <AgentActivityTimeline events={msg.partsJson.events} />
                          )}
                          {msg.partsJson.decision.ruleEvaluations.length > 0 && (
                            <div className="grid gap-2 sm:grid-cols-2">
                              {msg.partsJson.decision.ruleEvaluations.map((ev) => (
                                <PolicyEvaluationCard
                                  key={`${ev.policyCode}-${ev.ruleCode}`}
                                  evaluation={ev}
                                />
                              ))}
                            </div>
                          )}
                          <div className="flex flex-wrap gap-2 text-xs">
                            {msg.requestId && (
                              <Link
                                href={`/requests/${msg.requestId}`}
                                className="underline"
                                style={{ color: 'var(--accent-primary)' }}
                              >
                                View request &amp; supply missing info →
                              </Link>
                            )}
                            {msg.decisionId && (
                              <Link
                                href={`/decisions/${msg.decisionId}`}
                                className="underline"
                                style={{ color: 'var(--text-secondary)' }}
                              >
                                Inspect immutable decision →
                              </Link>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className="space-y-2.5">
                          <div
                            className="rounded-[var(--radius-lg)] border p-4 space-y-2.5"
                            style={{
                              borderColor:
                                msg.partsJson?.responseType === 'conflicting_information'
                                  ? 'var(--status-warning)'
                                  : 'var(--border)',
                              backgroundColor: 'var(--surface)',
                              color: 'var(--text-primary)',
                            }}
                          >
                            {msg.partsJson?.responseType && (
                              <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono uppercase tracking-wider">
                                <span
                                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5"
                                  style={{
                                    backgroundColor:
                                      msg.partsJson.responseType === 'conflicting_information'
                                        ? 'var(--status-warning-bg)'
                                        : msg.partsJson.responseType === 'missing_information'
                                          ? 'var(--status-warning-bg)'
                                          : 'var(--surface-elevated)',
                                    color:
                                      msg.partsJson.responseType === 'conflicting_information' ||
                                      msg.partsJson.responseType === 'missing_information'
                                        ? 'var(--status-warning)'
                                        : 'var(--accent-primary)',
                                  }}
                                >
                                  {msg.partsJson.responseType === 'conflicting_information' ? (
                                    <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                                  ) : (
                                    <BookOpen className="h-3 w-3" aria-hidden="true" />
                                  )}
                                  {msg.partsJson.responseType.replace(/_/g, ' ')}
                                </span>
                                {msg.partsJson.retrievalMode &&
                                  msg.partsJson.retrievalMode !== 'none' && (
                                    <span style={{ color: 'var(--text-muted)' }}>
                                      mode: {msg.partsJson.retrievalMode.replace(/_/g, ' ')}
                                    </span>
                                  )}
                              </div>
                            )}

                            {msg.partsJson?.conflict && (
                              <div
                                className="rounded-[var(--radius-md)] border px-3 py-2 text-xs"
                                style={{
                                  borderColor: 'var(--status-warning)',
                                  backgroundColor: 'var(--status-warning-bg)',
                                  color: 'var(--text-primary)',
                                }}
                              >
                                {msg.partsJson.conflict.summary}
                              </div>
                            )}

                            <div className="whitespace-pre-wrap text-sm leading-relaxed">
                              {msg.content}
                            </div>

                            {msg.partsJson?.citations && msg.partsJson.citations.length > 0 && (
                              <div
                                className="border-t pt-2.5 space-y-1.5"
                                style={{ borderColor: 'var(--border-subtle)' }}
                              >
                                <p
                                  className="text-[11px] font-semibold uppercase tracking-wide"
                                  style={{ color: 'var(--text-muted)' }}
                                >
                                  Sources ({msg.partsJson.citations.length})
                                </p>
                                <div className="grid gap-1.5 sm:grid-cols-2">
                                  {msg.partsJson.citations.map((cit, idx) => (
                                    <div
                                      key={cit.chunkId}
                                      className="rounded-[var(--radius-md)] border px-2.5 py-2 text-[11px] space-y-0.5"
                                      style={{
                                        borderColor: 'var(--border-subtle)',
                                        backgroundColor: 'var(--bg)',
                                      }}
                                    >
                                      <p className="font-medium truncate" style={{ color: 'var(--text-primary)' }}>
                                        [{idx + 1}] {cit.title}
                                      </p>
                                      <p className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                                        v{cit.versionNumber}
                                        {cit.sectionHeading ? ` · §${cit.sectionHeading}` : ''}
                                        {cit.pageNumber ? ` · p.${cit.pageNumber}` : ''}
                                        {` · ${cit.matchType}`}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}

            {submitError && (
              <div
                className="flex items-start gap-2 rounded-[var(--radius-md)] border p-3 text-xs"
                style={{
                  borderColor: 'var(--status-rejected)',
                  backgroundColor: 'var(--status-rejected-bg)',
                  color: 'var(--text-primary)',
                }}
                role="alert"
              >
                <AlertCircle className="h-4 w-4 shrink-0" style={{ color: 'var(--status-rejected)' }} />
                <div>
                  <p className="font-medium">{submitError.message}</p>
                  {submitError.correlationId && (
                    <p className="font-mono text-[10px] opacity-80">ID: {submitError.correlationId}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Floating Composer */}
        <div
          className="border-t p-3 sm:p-4"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <div className="mx-auto max-w-3xl space-y-2">
            {(uploadedEvidence.length > 0 || uploadError) && (
              <div className="flex flex-wrap items-center gap-2">
                {uploadedEvidence.map((ev) => (
                  <span
                    key={ev.id}
                    className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs"
                    style={{
                      borderColor: 'var(--border)',
                      backgroundColor: 'var(--surface-elevated)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <FileText className="h-3 w-3" aria-hidden="true" />
                    <span className="max-w-[160px] truncate">{ev.name}</span>
                    <button
                      type="button"
                      onClick={() => setUploadedEvidence((prev) => prev.filter((x) => x.id !== ev.id))}
                      aria-label={`Remove ${ev.name}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
                {uploadError && (
                  <span className="text-xs" style={{ color: 'var(--status-rejected)' }}>
                    {uploadError}
                  </span>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2 text-xs">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as 'expense' | 'refund' | 'purchase')}
                aria-label="Request category"
                className="rounded-[var(--radius-md)] border px-2 py-1"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--surface-elevated)',
                  color: 'var(--text-primary)',
                }}
              >
                <option value="expense">Expense</option>
                <option value="refund">Refund</option>
                <option value="purchase">Purchase</option>
              </select>
              <input
                type="number"
                min="0"
                step="0.01"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="Amount USD (optional)"
                aria-label="Amount in USD"
                className="w-40 rounded-[var(--radius-md)] border px-2 py-1"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--surface-elevated)',
                  color: 'var(--text-primary)',
                }}
              />
            </div>

            <div
              className="flex items-end gap-2 rounded-[var(--radius-lg)] border p-2"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)' }}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.docx,.png,.jpg,.jpeg,.webp,.txt,.md,.csv,.json"
                onChange={(e) => void handleFilePick(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                aria-label="Upload supporting evidence"
                title="Attach receipt or evidence file"
                className="meero-focus-ring inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] border transition-colors hover:bg-[var(--surface-hover)]"
                style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
              >
                <Paperclip className="h-4 w-4" aria-hidden="true" />
              </button>

              <textarea
                rows={1}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={uploading ? 'Uploading attachment…' : 'Describe your request (Enter to send, Shift+Enter newline)…'}
                className="min-h-[36px] max-h-32 flex-1 resize-none bg-transparent px-1 py-1.5 text-sm focus:outline-none"
                style={{ color: 'var(--text-primary)' }}
              />

              {sendMutation.isPending ? (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  aria-label="Cancel evaluation"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-white"
                  style={{ backgroundColor: 'var(--status-rejected)' }}
                >
                  <Square className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSend}
                  disabled={!draft.trim() || uploading}
                  aria-label="Send request"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-md)] text-white disabled:opacity-40"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <Send className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
