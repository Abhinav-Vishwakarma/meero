'use client';

import type {
  AssistantResponseType,
  DecisionEvaluationOutput,
  ExecutionEvent,
  KnowledgeCitation,
  KnowledgeConflict,
} from '@meero/contracts';
import { DecisionSummaryCard, MeeroLogo } from '@meero/ui';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowUp,
  BookOpen,
  Command,
  FileText,
  Mic,
  MicOff,
  Plus,
  Square,
  X,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AgentActivityTimeline } from '@/components/agent-activity-timeline';
import { ChatShell } from '@/components/chat-shell';
import { CsvImportChatCard } from '@/components/chat/csv-import-card';
import { DecisionWorkflowCard, type WorkflowKind } from '@/components/chat/decision-workflow-card';
import { PolicyChatCard } from '@/components/chat/policy-chat-card';
import { type SpeechLanguage, useSpeechRecognition } from '@/hooks/use-speech-recognition';
import { apiFetch, apiUpload } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { filterSlashCommands, SLASH_COMMANDS, type SlashCommandDef } from '@/lib/slash-commands';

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
    decision?: DecisionEvaluationOutput;
    events?: ExecutionEvent[];
  };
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

type ActiveCard =
  | null
  | { kind: 'workflow'; workflow: WorkflowKind }
  | { kind: 'import' }
  | { kind: 'policy-create' }
  | { kind: 'policy-edit' }
  | { kind: 'help' };

export function ChatFirstAssistant({
  initialConversationId,
}: {
  initialConversationId?: string;
}): React.ReactElement {
  const qc = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const [activeConvId, setActiveConvId] = useState<string | null>(initialConversationId ?? null);
  const [draft, setDraft] = useState('');
  const [slashOpen, setSlashOpen] = useState(false);
  const [activeCard, setActiveCard] = useState<ActiveCard>(null);
  const [uploadedEvidence, setUploadedEvidence] = useState<UploadedEvidenceRef[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Prefill from landing page floating composer (?prompt=...)
  useEffect(() => {
    const prefill = searchParams.get('prompt');
    if (prefill) {
      setDraft(prefill);
    }
  }, [searchParams]);

  // Browser-native Web Speech API (zero paid transcription API, never auto-submits)
  const onVoiceFinal = useCallback((chunk: string) => {
    setDraft((prev) => (prev ? `${prev} ${chunk}` : chunk));
  }, []);
  const speech = useSpeechRecognition(onVoiceFinal);

  const convListQuery = useQuery({
    queryKey: queryKeys.conversations.all(),
    queryFn: () => apiFetch<{ items: ConversationRow[] }>('/api/v1/conversations'),
  });

  const convDetailQuery = useQuery({
    queryKey: ['conversations', 'detail', activeConvId],
    queryFn: () => apiFetch<ConversationDetail>(`/api/v1/conversations/${activeConvId}`),
    enabled: Boolean(activeConvId),
  });

  const messages = convDetailQuery.data?.messages ?? [];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeCard]);

  const sendMutation = useMutation({
    mutationFn: async (text: string) => {
      let convId = activeConvId;
      if (!convId) {
        const created = await apiFetch<ConversationRow>('/api/v1/conversations', {
          method: 'POST',
          body: { title: text.slice(0, 60) },
        });
        convId = created.id;
        setActiveConvId(convId);
        void qc.invalidateQueries({ queryKey: queryKeys.conversations.all() });
      }
      const controller = new AbortController();
      abortRef.current = controller;
      return apiFetch<{ message?: MessageRow }>(`/api/v1/conversations/${convId}/messages`, {
        method: 'POST',
        body: {
          content: text,
          evidenceItemIds: uploadedEvidence.map((e) => e.id),
        },
        signal: controller.signal,
      });
    },
    onSuccess: () => {
      setDraft('');
      setUploadedEvidence([]);
      setSubmitError(null);
      abortRef.current = null;
      void qc.invalidateQueries({ queryKey: ['conversations', 'detail', activeConvId] });
      void qc.invalidateQueries({ queryKey: queryKeys.conversations.all() });
    },
    onError: (e: unknown) => {
      abortRef.current = null;
      setSubmitError(e instanceof Error ? e.message : 'Unable to send message.');
    },
  });

  const handleSelectCommand = (cmd: SlashCommandDef) => {
    setSlashOpen(false);
    setDraft('');
    if (cmd.id === 'refund' || cmd.id === 'expense' || cmd.id === 'payment') {
      setActiveCard({ kind: 'workflow', workflow: cmd.id });
    } else if (cmd.id === 'import') {
      setActiveCard({ kind: 'import' });
    } else if (cmd.id === 'policy-create') {
      setActiveCard({ kind: 'policy-create' });
    } else if (cmd.id === 'policy-edit') {
      setActiveCard({ kind: 'policy-edit' });
    } else if (cmd.id === 'help') {
      setActiveCard({ kind: 'help' });
    } else if (cmd.id === 'employee') {
      router.push('/records/employees');
    } else if (cmd.id === 'customer') {
      router.push('/records/customers');
    } else if (cmd.id === 'transaction') {
      router.push('/records/transactions');
    } else if (cmd.id === 'records') {
      router.push('/records');
    } else if (cmd.id === 'policy') {
      router.push('/policies');
    } else if (cmd.id === 'exception') {
      router.push('/exceptions');
    } else if (cmd.id === 'status') {
      router.push('/requests');
    } else if (cmd.id === 'history') {
      router.push('/activity');
    } else if (cmd.id === 'organization') {
      router.push('/organization');
    }
  };

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setSubmitError(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', file.name);
      fd.append('sourceType', 'verified_upload');
      const res = await apiUpload<{ id: string; title: string; status: string }>(
        '/api/v1/evidence',
        fd,
      );
      setUploadedEvidence((prev) => [...prev, { id: res.id, name: res.title, status: res.status }]);
    } catch (e: unknown) {
      setSubmitError(e instanceof Error ? e.message : 'File upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleSend = () => {
    const trimmed = draft.trim();
    if (!trimmed || sendMutation.isPending) return;
    if (trimmed.startsWith('/')) {
      const match = filterSlashCommands(trimmed)[0];
      if (match && trimmed.split(/\s+/)[0] === match.command) {
        handleSelectCommand(match);
        return;
      }
    }
    sendMutation.mutate(trimmed);
  };

  const slashQuery = draft.startsWith('/') ? draft : '';
  const visibleCommands = filterSlashCommands(slashQuery);

  return (
    <ChatShell
      conversations={convListQuery.data?.items ?? []}
      activeConversationId={activeConvId}
      onSelectConversation={(id) => {
        setActiveConvId(id);
        setActiveCard(null);
      }}
      onNewChat={() => {
        setActiveConvId(null);
        setActiveCard(null);
        setDraft('');
      }}
      onOpenCommands={() => setSlashOpen((o) => !o)}
      onOpenHelp={() => setActiveCard({ kind: 'help' })}
    >
      {/* Spacious central conversation thread */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 pb-8">
          {messages.length === 0 && !activeCard && (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-5">
              <MeeroLogo size={42} showWordmark={false} animated />
              <div className="space-y-1.5">
                <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  Verify before you act.
                </h1>
                <p className="text-xs opacity-70 max-w-md" style={{ color: 'var(--text-primary)' }}>
                  Ask about company policies, or type <span className="font-mono font-semibold">/</span> for structured refunds, expenses, vendor payments, CSV imports, and policy editing.
                </p>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {['/refund', '/expense', '/payment', '/import', '/policy-edit'].map((cmdStr) => {
                  const found = SLASH_COMMANDS.find((c) => c.command === cmdStr);
                  if (!found) return null;
                  return (
                    <button
                      key={cmdStr}
                      type="button"
                      onClick={() => handleSelectCommand(found)}
                      className="rounded-full border px-3.5 py-1.5 text-xs font-medium backdrop-blur-md transition-colors hover:bg-white/15"
                      style={{
                        borderColor: 'var(--border)',
                        backgroundColor: 'color-mix(in srgb, var(--surface) 45%, transparent)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <span className="font-mono font-semibold mr-1">{cmdStr}</span>
                      {found.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Persisted conversation messages */}
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const decision = msg.partsJson?.decision;
            const citations = msg.partsJson?.citations ?? [];
            const conflict = msg.partsJson?.conflict;
            const events = msg.partsJson?.events ?? [];

            return (
              <div key={msg.id} className={`flex flex-col gap-2 ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                    isUser
                      ? 'rounded-br-sm meero-chat-pill-cta'
                      : 'rounded-bl-sm backdrop-blur-md border'
                  }`}
                  style={
                    isUser
                      ? undefined
                      : {
                          backgroundColor: 'color-mix(in srgb, #181422 78%, transparent)',
                          borderColor: 'rgba(255,255,255,0.08)',
                          color: '#F6F2EB',
                        }
                  }
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>
                </div>

                {!isUser && events.length > 0 && (
                  <div className="w-full max-w-xl">
                    <AgentActivityTimeline events={events} />
                  </div>
                )}

                {!isUser && conflict && (
                  <div
                    className="flex max-w-xl items-start gap-2 rounded-xl border px-3 py-2 text-[11px]"
                    style={{
                      borderColor: 'var(--status-pending)',
                      backgroundColor: 'var(--status-pending-bg)',
                      color: 'var(--status-pending)',
                    }}
                  >
                    <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    <span>{conflict.summary}</span>
                  </div>
                )}

                {!isUser && decision && (
                  <div className="w-full max-w-xl">
                    <DecisionSummaryCard
                      decision={decision.decision}
                      reasonSummary={decision.reasonSummary}
                      reasonCodes={decision.reasonCodes}
                      riskLevel={decision.riskLevel}
                      policyVersionIds={decision.policyVersionIds}
                      evidenceVersionIds={decision.evidenceVersionIds}
                      simulated
                    />
                  </div>
                )}

                {!isUser && citations.length > 0 && (
                  <div className="flex max-w-xl flex-wrap gap-1.5">
                    {citations.map((c, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px]"
                        style={{
                          borderColor: 'var(--border)',
                          backgroundColor: 'color-mix(in srgb, var(--surface) 60%, transparent)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <BookOpen className="h-3 w-3 opacity-70" aria-hidden="true" />
                        {c.title}
                        {c.sectionHeading ? ` · ${c.sectionHeading}` : ''}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {/* Active inline structured workflow card */}
          {activeCard?.kind === 'workflow' && (
            <DecisionWorkflowCard
              kind={activeCard.workflow}
              onClose={() => setActiveCard(null)}
            />
          )}
          {activeCard?.kind === 'import' && (
            <CsvImportChatCard onClose={() => setActiveCard(null)} />
          )}
          {(activeCard?.kind === 'policy-create' || activeCard?.kind === 'policy-edit') && (
            <PolicyChatCard
              mode={activeCard.kind === 'policy-create' ? 'create' : 'edit'}
              onClose={() => setActiveCard(null)}
            />
          )}
          {activeCard?.kind === 'help' && (
            <div
              className="rounded-2xl border p-4 space-y-2.5 backdrop-blur-md"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'color-mix(in srgb, var(--surface) 88%, transparent)',
                color: 'var(--text-primary)',
              }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Available Slash Commands</h3>
                <button type="button" onClick={() => setActiveCard(null)} aria-label="Close help" className="h-6 w-6 inline-flex items-center justify-center rounded-full">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-2">
                {SLASH_COMMANDS.map((cmd) => (
                  <button
                    key={cmd.id}
                    type="button"
                    onClick={() => handleSelectCommand(cmd)}
                    className="rounded-xl border px-3 py-2 text-left text-xs transition-colors hover:bg-[var(--surface-hover)]"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <p className="font-mono font-semibold text-[var(--accent-primary)]">{cmd.command}</p>
                    <p className="text-[11px] opacity-70">{cmd.description}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Floating rounded bottom composer matching Reference Image 2 */}
      <div className="relative px-4 pb-5 pt-2 sm:px-8">
        <div className="relative mx-auto w-full max-w-3xl">
          {/* Slash command popover (0 AI calls) */}
          {(slashOpen || draft.startsWith('/')) && visibleCommands.length > 0 && (
            <div
              className="absolute bottom-full left-0 right-0 mb-2 max-h-64 overflow-y-auto rounded-2xl border p-2 shadow-2xl backdrop-blur-xl z-20"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'color-mix(in srgb, var(--surface) 94%, transparent)',
                color: 'var(--text-primary)',
              }}
            >
              <p className="px-2.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider opacity-55">
                Quick Actions · Zero AI calls
              </p>
              {visibleCommands.map((cmd) => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => handleSelectCommand(cmd)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs transition-colors hover:bg-[var(--surface-hover)]"
                >
                  <div className="min-w-0">
                    <span className="font-mono font-semibold text-[var(--accent-primary)] mr-2">{cmd.command}</span>
                    <span className="font-medium">{cmd.label}</span>
                    <p className="truncate text-[10px] opacity-60">{cmd.description}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Voice interim transcript / error banner */}
          {(speech.listening || speech.error || submitError) && (
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-[11px] backdrop-blur-md" style={{ backgroundColor: 'rgba(0,0,0,0.28)', color: '#F6F2EB' }}>
              <span>
                {speech.listening
                  ? `Listening (${speech.lang})… ${speech.interimText}`
                  : speech.error ?? submitError}
              </span>
              {speech.listening && (
                <select
                  value={speech.lang}
                  onChange={(e) => speech.setLang(e.target.value as SpeechLanguage)}
                  aria-label="Speech language"
                  className="rounded-md bg-white/15 px-1.5 py-0.5 text-[10px] text-white"
                >
                  <option value="en-IN">English (India)</option>
                  <option value="hi-IN">Hindi (India)</option>
                </select>
              )}
            </div>
          )}

          {/* Attachment chips */}
          {uploadedEvidence.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {uploadedEvidence.map((ev) => (
                <span
                  key={ev.id}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 text-[11px] text-[#1A1724]"
                >
                  <FileText className="h-3 w-3" />
                  <span className="max-w-[160px] truncate">{ev.name}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${ev.name}`}
                    onClick={() => setUploadedEvidence((prev) => prev.filter((item) => item.id !== ev.id))}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Rounded pill composer matching Reference Image 2 */}
          <div className="meero-chat-composer-surface rounded-[28px] px-4 pt-3 pb-2.5">
            <textarea
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                } else if (e.key === 'Escape') {
                  setSlashOpen(false);
                }
              }}
              placeholder="Type a message or / for actions…"
              aria-label="Message composer"
              className="w-full resize-none bg-transparent text-sm text-[#1A1724] placeholder:text-[#1A1724]/50 focus:outline-none max-h-36"
            />

            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  onChange={(e) => void handleUpload(e.target.files?.[0])}
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  title="Attach supporting evidence"
                  aria-label="Attach supporting evidence"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#1A1724]/75 transition-colors hover:bg-black/8"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlashOpen((o) => !o)}
                  title="Slash commands (/)"
                  aria-label="Toggle slash commands"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#1A1724]/75 transition-colors hover:bg-black/8"
                >
                  <Command className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!speech.supported}
                  onClick={speech.toggle}
                  title={
                    speech.supported
                      ? speech.listening
                        ? 'Stop voice input'
                        : 'Start voice input (en-IN / hi-IN)'
                      : 'Voice input unsupported in this browser'
                  }
                  aria-label={speech.listening ? 'Stop voice input' : 'Start voice input'}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors disabled:opacity-35 ${
                    speech.listening
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'text-[#1A1724]/75 hover:bg-black/8'
                  }`}
                >
                  {speech.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>

                {sendMutation.isPending ? (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    aria-label="Stop generation"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1A1724] text-[#F6F2EB]"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!draft.trim()}
                    onClick={handleSend}
                    aria-label="Send message"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#1A1724] text-[#F6F2EB] transition-transform hover:scale-105 disabled:opacity-35"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </ChatShell>
  );
}
