'use client';

import type {
  AdvisoryDecisionSignals,
  DecisionEvaluationOutput,
  ExecutionEvent,
} from '@meero/contracts';
import {
  DecisionSummaryCard,
  EvidenceVerificationCard,
  MEERO_MOTION,
  MeeroLogo,
  PolicyEvaluationCard,
} from '@meero/ui';
import {
  AlertCircle,
  FileText,
  Paperclip,
  RefreshCw,
  Send,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import React, { useRef, useState } from 'react';
import { ApiClientError, apiFetch } from '@/lib/api-client';
import { useUiStore } from '@/stores/ui-store';
import { AgentActivityTimeline } from './agent-activity-timeline';

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'text/csv',
  'application/json',
]);

export interface DemoScenario {
  id: string;
  label: string;
  prompt: string;
  roleLabel: string;
  events: ExecutionEvent[];
  result: DecisionEvaluationOutput;
}

interface AttachedFileMeta {
  id: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
}

interface LiveEvaluationResponse extends DecisionEvaluationOutput {
  runId: string;
  correlationId: string;
  isDemo: boolean;
  events: ExecutionEvent[];
  advisorySignals?: AdvisoryDecisionSignals;
  modelUsage?: {
    provider: string;
    modelName: string;
    inputTokens: number;
    outputTokens: number;
    latencyMs: number;
    status: string;
  };
}

export interface ChatWorkbenchProps {
  scenarios: readonly DemoScenario[];
  welcomeTitle?: string;
  welcomeSubtitle?: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ChatWorkbench({
  scenarios,
  welcomeTitle = 'Verify before you act.',
  welcomeSubtitle = 'Submit a request with supporting evidence. Meero evaluates active policies and authoritative records before any action executes.',
}: ChatWorkbenchProps): React.ReactElement {
  const composerDraft = useUiStore((s) => s.composerDraft);
  const setComposerDraft = useUiStore((s) => s.setComposerDraft);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const [attachments, setAttachments] = useState<AttachedFileMeta[]>([]);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);
  const [submittedText, setSubmittedText] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState<{ message: string; correlationId?: string } | null>(null);
  const [liveResponse, setLiveResponse] = useState<LiveEvaluationResponse | null>(null);
  const [selectedScenario, setSelectedScenario] = useState<DemoScenario | null>(
    scenarios[0] ?? null,
  );
  const [lastPayload, setLastPayload] = useState<{
    message: string;
    attachments: AttachedFileMeta[];
  } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAttachmentError(null);
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;

    const accepted: AttachedFileMeta[] = [];
    for (const file of files) {
      if (attachments.length + accepted.length >= 5) {
        setAttachmentError('Maximum of 5 attachments per request.');
        break;
      }
      if (file.size === 0) {
        setAttachmentError(`"${file.name}" is empty.`);
        continue;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        setAttachmentError(`"${file.name}" exceeds the 10 MB limit.`);
        continue;
      }
      const mime = file.type || 'application/octet-stream';
      if (!ALLOWED_MIME_TYPES.has(mime)) {
        setAttachmentError(`Unsupported file type (${mime}) for "${file.name}".`);
        continue;
      }
      accepted.push({
        id: `${Date.now()}-${file.name}`,
        name: file.name,
        mimeType: mime,
        sizeBytes: file.size,
      });
    }

    if (accepted.length > 0) {
      setAttachments((prev) => [...prev, ...accepted]);
    }
    e.target.value = '';
  };

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id));
  };

  const executeEvaluation = async (message: string, files: AttachedFileMeta[]) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setIsSubmitting(true);
    setApiError(null);
    setSubmittedText(message);
    setSelectedScenario(null);
    setLastPayload({ message, attachments: files });

    try {
      const data = await apiFetch<LiveEvaluationResponse>('/api/v1/demo/evaluate', {
        method: 'POST',
        body: {
          message,
          attachments: files.map(({ name, mimeType, sizeBytes }) => ({
            name,
            mimeType,
            sizeBytes,
          })),
        },
        signal: controller.signal,
      });
      setLiveResponse(data);
      setComposerDraft('');
      setAttachments([]);
    } catch (err: unknown) {
      if (controller.signal.aborted) {
        setApiError({ message: 'Request cancelled.' });
        return;
      }
      if (err instanceof ApiClientError) {
        setApiError({
          message: err.message,
          ...(err.correlationId ? { correlationId: err.correlationId } : {}),
        });
      } else {
        setApiError({
          message:
            'Could not reach the Meero API (http://localhost:3001). Ensure pnpm run dev:api is running.',
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = composerDraft.trim();
    if (!trimmed || isSubmitting) return;
    void executeEvaluation(trimmed, attachments);
  };

  const handleCancel = () => {
    abortRef.current?.abort();
    setIsSubmitting(false);
  };

  const activeResult: DecisionEvaluationOutput | null =
    liveResponse ?? selectedScenario?.result ?? null;
  const activeEvents: ExecutionEvent[] =
    liveResponse?.events ?? selectedScenario?.events ?? [];

  return (
    <div className="mx-auto flex h-full max-w-4xl flex-col px-4 py-6">
      <div className="flex-1 space-y-6 pb-8">
        <div className="flex flex-col items-center text-center space-y-3 py-4">
          <MeeroLogo size={40} showWordmark={false} animated={isSubmitting} />
          <h2 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {welcomeTitle}
          </h2>
          <p className="max-w-xl text-sm" style={{ color: 'var(--text-secondary)' }}>
            {welcomeSubtitle}
          </p>
        </div>

        {/* Scenario Suggestions */}
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Example scenarios">
          {scenarios.map((scenario) => {
            const active = !liveResponse && selectedScenario?.id === scenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => {
                  setLiveResponse(null);
                  setApiError(null);
                  setSelectedScenario(scenario);
                  setSubmittedText(scenario.prompt);
                  setComposerDraft(scenario.prompt);
                }}
                className="meero-focus-ring inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  borderColor: active ? 'var(--brand-indigo)' : 'var(--border)',
                  backgroundColor: active ? 'var(--surface-elevated)' : 'var(--surface)',
                  color: 'var(--text-primary)',
                }}
              >
                <Sparkles className="h-3 w-3" style={{ color: 'var(--brand-cyan)' }} aria-hidden="true" />
                {scenario.label}
              </button>
            );
          })}
        </div>

        {apiError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border p-3.5 text-xs"
            style={{
              borderColor: 'var(--status-reject)',
              backgroundColor: 'var(--status-reject-bg)',
              color: 'var(--status-reject)',
            }}
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-medium">{apiError.message}</p>
                {apiError.correlationId && (
                  <p className="mt-0.5 font-mono text-[11px] opacity-85">
                    ID: {apiError.correlationId}
                  </p>
                )}
              </div>
            </div>
            {lastPayload && (
              <button
                type="button"
                onClick={() => void executeEvaluation(lastPayload.message, lastPayload.attachments)}
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-medium"
                style={{ borderColor: 'currentColor' }}
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Retry
              </button>
            )}
          </div>
        )}

        {(isSubmitting || activeResult) && (
          <motion.div
            key={liveResponse?.runId ?? selectedScenario?.id ?? 'submitting'}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MEERO_MOTION.duration.page, ease: MEERO_MOTION.ease }}
            className="space-y-4"
          >
            {/* User message bubble */}
            {(submittedText || selectedScenario?.prompt) && (
              <div className="flex justify-end">
                <div
                  className="max-w-xl rounded-[var(--radius-xl)] border px-4 py-2.5 text-sm"
                  style={{
                    backgroundColor: 'var(--surface-elevated)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {submittedText ?? selectedScenario?.prompt}
                </div>
              </div>
            )}

            {/* Real Activity Timeline */}
            <AgentActivityTimeline
              events={activeEvents}
              isActive={isSubmitting}
              onCancel={isSubmitting ? handleCancel : undefined}
              defaultExpanded={Boolean(liveResponse) || isSubmitting}
            />

            {/* Model usage telemetry badge when Gemini Decision 2 executed */}
            {liveResponse?.modelUsage && (
              <div
                className="flex flex-wrap items-center gap-3 rounded-[var(--radius-md)] border px-3 py-2 font-mono text-[11px]"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--text-secondary)',
                }}
              >
                <span>Model: {liveResponse.modelUsage.modelName}</span>
                <span>In: {liveResponse.modelUsage.inputTokens} tok</span>
                <span>Out: {liveResponse.modelUsage.outputTokens} tok</span>
                <span>Latency: {liveResponse.modelUsage.latencyMs}ms</span>
              </div>
            )}

            {activeResult && (
              <>
                <DecisionSummaryCard
                  decision={activeResult.decision}
                  reasonSummary={activeResult.reasonSummary}
                  reasonCodes={activeResult.reasonCodes}
                  riskLevel={activeResult.riskLevel}
                  policyVersionIds={activeResult.policyVersionIds}
                  evidenceVersionIds={activeResult.evidenceVersionIds}
                  simulated={activeResult.simulatedAction.simulated}
                />

                {activeResult.decision === 'request_info' && (
                  <div
                    className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border p-3.5 text-xs"
                    style={{
                      borderColor: 'var(--status-pending)',
                      backgroundColor: 'var(--status-pending-bg)',
                      color: 'var(--status-pending)',
                    }}
                  >
                    <p className="font-medium">
                      Missing supporting evidence. Attach your receipt or invoice and re-submit.
                    </p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="rounded-full border px-3 py-1 font-semibold"
                      style={{ borderColor: 'currentColor' }}
                    >
                      Attach Evidence
                    </button>
                  </div>
                )}

                {activeResult.ruleEvaluations.length > 0 && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {activeResult.ruleEvaluations.map((ev) => (
                      <PolicyEvaluationCard key={`${ev.policyCode}-${ev.ruleCode}`} evaluation={ev} />
                    ))}
                  </div>
                )}

                {activeResult.evidenceVersionIds.length > 0 && (
                  <EvidenceVerificationCard
                    evidence={{
                      versionId:
                        activeResult.evidenceVersionIds[0] ??
                        '00000000-0000-4000-8000-000000000001',
                      sourceType: 'verified_upload',
                      scanStatus: 'verified',
                      label: 'Verified Supporting Evidence',
                      facts: { receiptPresent: true },
                    }}
                  />
                )}
              </>
            )}
          </motion.div>
        )}
      </div>

      {/* Hidden real file input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.csv,.json"
        onChange={handleFileChange}
        className="sr-only"
        aria-label="Choose evidence files"
      />

      {/* Floating Gemini-inspired Prompt Input */}
      <form
        onSubmit={handleSubmit}
        className="sticky bottom-3 rounded-[var(--radius-xl)] border p-2.5 shadow-sm space-y-2"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: isSubmitting ? 'var(--brand-indigo)' : 'var(--border)',
        }}
        aria-label="Submit decision request"
      >
        {attachmentError && (
          <p className="px-2 text-xs font-medium" style={{ color: 'var(--status-reject)' }} role="alert">
            {attachmentError}
          </p>
        )}

        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-1.5 px-1">
            {attachments.map((att) => (
              <span
                key={att.id}
                className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs"
                style={{
                  borderColor: 'var(--border)',
                  backgroundColor: 'var(--surface-elevated)',
                  color: 'var(--text-primary)',
                }}
              >
                <FileText className="h-3 w-3" style={{ color: 'var(--brand-cyan)' }} aria-hidden="true" />
                <span className="max-w-[160px] truncate">{att.name}</span>
                <span className="font-mono text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {formatBytes(att.sizeBytes)}
                </span>
                <button
                  type="button"
                  onClick={() => removeAttachment(att.id)}
                  aria-label={`Remove ${att.name}`}
                  className="rounded-full p-0.5 hover:bg-[var(--surface-hover)]"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isSubmitting}
            aria-label="Attach evidence file"
            title="Attach evidence (PDF, image, TXT, CSV, JSON — max 10 MB)"
            className="meero-focus-ring inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors hover:bg-[var(--surface-hover)] disabled:opacity-40"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
          >
            <Paperclip className="h-4 w-4" />
          </button>
          <textarea
            value={composerDraft}
            onChange={(e) => setComposerDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            rows={1}
            disabled={isSubmitting}
            placeholder="Describe your request (e.g. Reimburse $250 for client supplies)…"
            aria-label="Request message"
            className="max-h-36 min-h-[36px] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm focus:outline-none disabled:opacity-60"
            style={{ color: 'var(--text-primary)' }}
          />
          {isSubmitting ? (
            <button
              type="button"
              onClick={handleCancel}
              aria-label="Cancel request"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: 'var(--status-reject)' }}
            >
              <Square className="h-3.5 w-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!composerDraft.trim()}
              aria-label="Send request"
              className="meero-focus-ring inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-40"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Send className="h-4 w-4" />
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
