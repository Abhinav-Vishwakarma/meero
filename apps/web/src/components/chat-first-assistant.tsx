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
  Check,
  ChevronDown,
  ChevronUp,
  Command,
  Copy,
  Download,
  FileText,
  Loader2,
  Mic,
  MicOff,
  Plus,
  RotateCcw,
  Square,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AgentActivityTimeline } from '@/components/agent-activity-timeline';
import { ChatShell } from '@/components/chat-shell';
import { CsvImportChatCard } from '@/components/chat/csv-import-card';
import { DecisionWorkflowCard, type WorkflowKind } from '@/components/chat/decision-workflow-card';
import { MarkdownMessage } from '@/components/chat/markdown-message';
import { PolicyChatCard } from '@/components/chat/policy-chat-card';
import { type SpeechLanguage, useSpeechRecognition } from '@/hooks/use-speech-recognition';
import { API_BASE_URL, apiFetch, apiUpload, getApiAuthToken } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';
import { filterSlashCommands, SLASH_COMMANDS, type SlashCommandDef } from '@/lib/slash-commands';
import { mergeExecutionEvents, streamRunEvents } from '@/lib/sse-client';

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
  optimistic?: boolean;
  failed?: boolean;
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

type ThreadCardItem =
  | { id: string; kind: 'workflow'; workflow: WorkflowKind }
  | { id: string; kind: 'import' }
  | { id: string; kind: 'policy-create' }
  | { id: string; kind: 'policy-edit' }
  | { id: string; kind: 'help' };

function deduplicateCitations(citations: KnowledgeCitation[]): KnowledgeCitation[] {
  const seen = new Set<string>();
  const out: KnowledgeCitation[] = [];
  for (const c of citations) {
    const key = `${c.sourceId}:${c.versionId}:${c.sectionHeading ?? ''}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
  }
  return out;
}

function CollapsibleReferences({ citations }: { citations: KnowledgeCitation[] }): React.ReactElement | null {
  const [open, setOpen] = useState(false);
  const unique = useMemo(() => deduplicateCitations(citations), [citations]);
  if (unique.length === 0) return null;

  return (
    <div className="w-full max-w-2xl">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-medium transition-colors hover:bg-[var(--surface-hover)]"
        style={{
          borderColor: 'var(--border)',
          backgroundColor: 'var(--surface)',
          color: 'var(--text-secondary)',
        }}
        aria-expanded={open}
      >
        <BookOpen className="h-3 w-3" aria-hidden="true" />
        <span>{open ? 'Hide references' : `Show references (${unique.length})`}</span>
        {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
      </button>

      {open && (
        <div
          className="mt-2 space-y-2 rounded-xl border p-3 backdrop-blur-md"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          {unique.map((c, idx) => (
            <div
              key={`${c.sourceId}-${c.versionId}-${idx}`}
              className="rounded-lg border p-2.5 text-xs space-y-1"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--surface-elevated)' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                  [{idx + 1}] {c.title}
                </p>
                <span className="font-mono text-[10px] uppercase opacity-70" style={{ color: 'var(--text-secondary)' }}>
                  {c.sourceType} · v{c.versionNumber}
                </span>
              </div>
              {c.sectionHeading && (
                <p className="text-[11px] font-medium" style={{ color: 'var(--accent-primary)' }}>
                  Section: {c.sectionHeading}
                </p>
              )}
              <p className="text-[11px] leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {c.snippet}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ChatFirstAssistant({
  initialConversationId,
}: {
  initialConversationId?: string;
}): React.ReactElement {
  const qc = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const [activeConvId, setActiveConvId] = useState<string | null>(
    initialConversationId ?? searchParams.get('conversationId') ?? null,
  );
  const [draft, setDraft] = useState('');
  const [slashOpen, setSlashOpen] = useState(false);
  const [threadCards, setThreadCards] = useState<ThreadCardItem[]>([]);
  const [optimisticMsgs, setOptimisticMsgs] = useState<MessageRow[]>([]);
  const [uploadedEvidence, setUploadedEvidence] = useState<UploadedEvidenceRef[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [liveRun, setLiveRun] = useState<{ runId: string; events: ExecutionEvent[] } | null>(null);

  const resizeComposer = useCallback(() => {
    const composer = composerRef.current;
    if (!composer) return;
    composer.style.height = 'auto';
    composer.style.height = `${Math.min(composer.scrollHeight, 220)}px`;
  }, []);

  useEffect(() => {
    resizeComposer();
  }, [draft, resizeComposer]);

  // Sync deep links (?prompt=... & ?conversationId=...)
  useEffect(() => {
    const prefill = searchParams.get('prompt');
    if (prefill) setDraft(prefill);
    const linkedConv = searchParams.get('conversationId');
    if (linkedConv) setActiveConvId(linkedConv);
  }, [searchParams]);

  // Browser-native Web Speech API (zero paid API, never auto-submits)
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

  const serverMessages = convDetailQuery.data?.messages ?? [];
  const messages = useMemo(() => {
    if (optimisticMsgs.length === 0) return serverMessages;
    const serverContents = new Set(serverMessages.filter((m) => m.role === 'user').map((m) => m.content));
    const pending = optimisticMsgs.filter((m) => m.failed || !serverContents.has(m.content));
    return [...serverMessages, ...pending];
  }, [serverMessages, optimisticMsgs]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, threadCards.length]);

  const sendMutation = useMutation({
    mutationFn: async ({ text, tempId }: { text: string; tempId: string }) => {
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
      const res = await apiFetch<{
        runId?: string;
        status?: string;
        userMessage?: MessageRow;
        assistantMessage?: MessageRow;
      }>(`/api/v1/conversations/${convId}/messages`, {
        method: 'POST',
        body: {
          content: text,
          evidenceItemIds: uploadedEvidence.map((e) => e.id),
        },
        signal: controller.signal,
      });
      return { convId, tempId, res };
    },
    onMutate: ({ text, tempId }) => {
      // Immediate optimistic display + instant composer clear
      setSubmitError(null);
      setDraft('');
      setOptimisticMsgs((prev) => [
        ...prev,
        {
          id: tempId,
          role: 'user',
          content: text,
          optimistic: true,
          createdAt: new Date().toISOString(),
        },
      ]);
    },
    onSuccess: ({ convId, tempId, res }) => {
      setUploadedEvidence([]);
      setOptimisticMsgs((prev) => prev.filter((m) => m.id !== tempId));

      // Immediately write returned messages into the query cache so the UI updates in 0 ms
      // instead of waiting for a second GET /conversations/:id round-trip.
      if (res.userMessage || res.assistantMessage) {
        qc.setQueryData<ConversationDetail>(['conversations', 'detail', convId], (prev) => {
          const base: ConversationDetail = prev ?? {
            id: convId,
            title: 'New Decision Request',
            pinned: false,
            updatedAt: new Date().toISOString(),
            messages: [],
          };
          const existingIds = new Set(base.messages.map((m) => m.id));
          const additions: MessageRow[] = [];
          if (res.userMessage && !existingIds.has(res.userMessage.id)) {
            additions.push(res.userMessage);
          }
          if (res.assistantMessage && !existingIds.has(res.assistantMessage.id)) {
            additions.push(res.assistantMessage);
          }
          if (additions.length === 0) return base;
          return {
            ...base,
            updatedAt: new Date().toISOString(),
            messages: [...base.messages, ...additions],
          };
        });
      }

      if (!res.assistantMessage) {
        void qc.invalidateQueries({ queryKey: ['conversations', 'detail', convId] });
      }
      void qc.invalidateQueries({ queryKey: queryKeys.conversations.all() });

      if (!res.runId) {
        abortRef.current = null;
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setLiveRun({ runId: res.runId, events: [] });
      void (async () => {
        const token = await getApiAuthToken();
        if (!token) {
          setSubmitError('Your session expired before the activity stream could connect.');
          setLiveRun(null);
          return;
        }
        await streamRunEvents({
          apiBaseUrl: API_BASE_URL,
          runId: res.runId as string,
          token,
          signal: controller.signal,
          onEvent: (event) => {
            setLiveRun((current) =>
              current && current.runId === res.runId
                ? { ...current, events: mergeExecutionEvents(current.events, event) }
                : current,
            );
            if (
              event.eventType === 'decision.completed' ||
              event.eventType === 'run.failed' ||
              event.eventType === 'run.cancelled'
            ) {
              controller.abort();
            }
          },
          onError: () => setSubmitError('Live activity disconnected. The final decision will still appear when ready.'),
        });
        abortRef.current = null;
        setLiveRun(null);
        await qc.invalidateQueries({ queryKey: ['conversations', 'detail', convId] });
        await qc.invalidateQueries({ queryKey: queryKeys.conversations.all() });
      })();
    },
    onError: (e: unknown, { tempId }) => {
      abortRef.current = null;
      const msg = e instanceof Error ? e.message : 'Unable to send message.';
      setSubmitError(msg);
      setOptimisticMsgs((prev) =>
        prev.map((m) => (m.id === tempId ? { ...m, failed: true, optimistic: false } : m)),
      );
    },
  });

  // Live elapsed timer during active AI request
  useEffect(() => {
    if (!sendMutation.isPending && !liveRun) {
      setElapsedSec(0);
      return undefined;
    }
    const start = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - start) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [liveRun, sendMutation.isPending]);

  const renameConvMutation = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) =>
      apiFetch(`/api/v1/conversations/${id}`, { method: 'PATCH', body: { title } }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.conversations.all() }),
  });

  const deleteConvMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/conversations/${id}`, { method: 'DELETE' }),
    onSuccess: (_res, id) => {
      if (activeConvId === id) {
        setActiveConvId(null);
        setThreadCards([]);
        setOptimisticMsgs([]);
      }
      void qc.invalidateQueries({ queryKey: queryKeys.conversations.all() });
    },
  });

  const handleSelectCommand = (cmd: SlashCommandDef) => {
    setSlashOpen(false);
    setDraft('');
    const cardId = `${cmd.id}-${Date.now()}`;
    if (cmd.id === 'refund' || cmd.id === 'expense' || cmd.id === 'payment') {
      setThreadCards((prev) => [...prev, { id: cardId, kind: 'workflow', workflow: cmd.id as WorkflowKind }]);
    } else if (cmd.id === 'import') {
      setThreadCards((prev) => [...prev, { id: cardId, kind: 'import' }]);
    } else if (cmd.id === 'policy-create') {
      setThreadCards((prev) => [...prev, { id: cardId, kind: 'policy-create' }]);
    } else if (cmd.id === 'policy-edit') {
      setThreadCards((prev) => [...prev, { id: cardId, kind: 'policy-edit' }]);
    } else if (cmd.id === 'help') {
      setThreadCards((prev) => [...prev, { id: cardId, kind: 'help' }]);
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

  const submitText = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sendMutation.isPending || liveRun) return;
    if (trimmed.startsWith('/')) {
      const match = filterSlashCommands(trimmed)[0];
      if (match && trimmed.split(/\s+/)[0] === match.command) {
        handleSelectCommand(match);
        return;
      }
    }
    const tempId = `temp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    sendMutation.mutate({ text: trimmed, tempId });
  };

  const handleCopyMessage = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMsgId(id);
      setTimeout(() => setCopiedMsgId(null), 1500);
    } catch {
      // Ignore clipboard failure cleanly.
    }
  };

  const handleDownloadMessage = (id: string, content: string) => {
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meero-response-${id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const slashQuery = draft.startsWith('/') ? draft : '';
  const visibleCommands = filterSlashCommands(slashQuery);

  return (
    <ChatShell
      conversations={convListQuery.data?.items ?? []}
      activeConversationId={activeConvId}
      onSelectConversation={(id) => {
        setActiveConvId(id);
        setOptimisticMsgs([]);
        setThreadCards([]);
      }}
      onNewChat={() => {
        setActiveConvId(null);
        setOptimisticMsgs([]);
        setThreadCards([]);
        setDraft('');
      }}
      onRenameConversation={(id, title) => renameConvMutation.mutate({ id, title })}
      onDeleteConversation={(id) => deleteConvMutation.mutate(id)}
      onOpenCommands={() => setSlashOpen((o) => !o)}
      onOpenHelp={() => setThreadCards((prev) => [...prev, { id: `help-${Date.now()}`, kind: 'help' }])}
    >
      {/* Spacious central conversation canvas */}
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 pb-8">
          {messages.length === 0 && threadCards.length === 0 && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex flex-col items-center justify-center py-20 text-center space-y-5"
            >
              <MeeroLogo size={42} showWordmark={false} animated />
              <div className="space-y-1.5">
                <h1 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
                  Verify before you act.
                </h1>
                <p className="text-xs opacity-75 max-w-md" style={{ color: 'var(--text-secondary)' }}>
                  Multi-source Evidence Evaluation and Risk Orchestration. Ask about company policies or type{' '}
                  <span className="font-mono font-semibold" style={{ color: 'var(--accent-primary)' }}>/</span>{' '}
                  for persistent structured workflows.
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
                      className="rounded-full border px-3.5 py-1.5 text-xs font-medium backdrop-blur-md transition-colors hover:bg-[var(--surface-hover)]"
                      style={{
                        borderColor: 'var(--border)',
                        backgroundColor: 'var(--surface)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      <span className="font-mono font-semibold mr-1" style={{ color: 'var(--accent-primary)' }}>
                        {cmdStr}
                      </span>
                      {found.label}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* Conversation messages */}
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const decision = msg.partsJson?.decision;
            const citations = msg.partsJson?.citations ?? [];
            const conflict = msg.partsJson?.conflict;
            const events = msg.partsJson?.events ?? [];

            return (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className={`flex flex-col gap-2.5 ${isUser ? 'items-end' : 'items-start'}`}
              >
                {isUser ? (
                  <div className="flex max-w-[85%] flex-col items-end gap-1">
                    <div className="meero-chat-pill-cta rounded-2xl rounded-br-sm px-4 py-2.5 text-[13.5px] leading-relaxed shadow-sm">
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    </div>
                    {msg.failed && (
                      <button
                        type="button"
                        onClick={() => {
                          setOptimisticMsgs((prev) => prev.filter((m) => m.id !== msg.id));
                          submitText(msg.content);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-medium"
                        style={{ color: 'var(--status-reject)' }}
                      >
                        <RotateCcw className="h-3 w-3" /> Failed — Retry
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="w-full space-y-3">
                    <MarkdownMessage content={msg.content} />

                    {/* Compact assistant actions */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      <button
                        type="button"
                        onClick={() => void handleCopyMessage(msg.id, msg.content)}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] opacity-70 transition-opacity hover:opacity-100 hover:bg-[var(--surface-hover)]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {copiedMsgId === msg.id ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        {copiedMsgId === msg.id ? 'Copied' : 'Copy'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadMessage(msg.id, msg.content)}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] opacity-70 transition-opacity hover:opacity-100 hover:bg-[var(--surface-hover)]"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        <Download className="h-3 w-3" /> Download
                      </button>
                    </div>
                  </div>
                )}

                {!isUser && events.length > 0 && (
                  <div className="w-full max-w-2xl">
                    <AgentActivityTimeline events={events} />
                  </div>
                )}

                {!isUser && conflict && (
                  <div
                    className="flex max-w-2xl items-start gap-2 rounded-xl border px-3 py-2 text-xs"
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
                  <div className="w-full max-w-2xl">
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

                {!isUser && <CollapsibleReferences citations={citations} />}
              </motion.div>
            );
          })}

          {liveRun && (
            <div className="w-full max-w-2xl">
              <AgentActivityTimeline
                events={liveRun.events}
                isActive
                onCancel={() => {
                  abortRef.current?.abort();
                  void apiFetch(`/api/v1/runs/${liveRun.runId}/cancel`, { method: 'POST' });
                }}
              />
              <p className="mt-1.5 font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                Live verification run · {elapsedSec}s
              </p>
            </div>
          )}

          {/* Waiting only for the API to create the run; milestones come from SSE. */}
          {!liveRun && sendMutation.isPending && (
            <div
              className="inline-flex w-fit items-center gap-2.5 rounded-full border px-4 py-2 text-xs backdrop-blur-md"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface)',
                color: 'var(--text-primary)',
              }}
              role="status"
            >
              <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: 'var(--accent-primary)' }} />
              <span>Thinking &amp; evaluating verified sources…</span>
              <span className="font-mono text-[10px] opacity-65">{elapsedSec}s</span>
            </div>
          )}

          {/* Persistent multi-workflow cards in the conversation thread */}
          {threadCards.map((card) => {
            const removeCard = () => setThreadCards((prev) => prev.filter((c) => c.id !== card.id));
            if (card.kind === 'workflow') {
              return <DecisionWorkflowCard key={card.id} kind={card.workflow} onClose={removeCard} />;
            }
            if (card.kind === 'import') {
              return <CsvImportChatCard key={card.id} onClose={removeCard} />;
            }
            if (card.kind === 'policy-create' || card.kind === 'policy-edit') {
              return (
                <PolicyChatCard
                  key={card.id}
                  mode={card.kind === 'policy-create' ? 'create' : 'edit'}
                  onClose={removeCard}
                />
              );
            }
            return (
              <div
                key={card.id}
                className="rounded-2xl border p-4 space-y-2.5 backdrop-blur-md"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }}
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">Available Slash Commands</h3>
                  <button type="button" onClick={removeCard} aria-label="Close help" className="h-6 w-6 inline-flex items-center justify-center rounded-full">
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
                      <p className="font-mono font-semibold" style={{ color: 'var(--accent-primary)' }}>{cmd.command}</p>
                      <p className="text-[11px] opacity-70">{cmd.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Floating rounded bottom composer */}
      <div className="relative px-4 pb-5 pt-2 sm:px-8">
        <div className="relative mx-auto w-full max-w-3xl">
          {(slashOpen || draft.startsWith('/')) && visibleCommands.length > 0 && (
            <div
              className="absolute bottom-full left-0 right-0 mb-2 max-h-64 overflow-y-auto rounded-2xl border p-2 shadow-2xl backdrop-blur-xl z-20"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface)',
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
                    <span className="font-mono font-semibold mr-2" style={{ color: 'var(--accent-primary)' }}>
                      {cmd.command}
                    </span>
                    <span className="font-medium">{cmd.label}</span>
                    <p className="truncate text-[10px] opacity-60">{cmd.description}</p>
                  </div>
                </button>
              ))}
            </div>
          )}

          {(speech.listening || speech.error || submitError) && (
            <div
              className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-1.5 text-[11px] backdrop-blur-md"
              style={{
                borderColor: 'var(--border)',
                backgroundColor: 'var(--surface)',
                color: speech.error || submitError ? 'var(--status-reject)' : 'var(--text-primary)',
              }}
            >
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
                  className="rounded-md border px-1.5 py-0.5 text-[10px]"
                  style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}
                >
                  <option value="en-IN">English (India)</option>
                  <option value="hi-IN">Hindi (India)</option>
                </select>
              )}
            </div>
          )}

          {uploadedEvidence.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {uploadedEvidence.map((ev) => (
                <span
                  key={ev.id}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] text-[#0B1220]"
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

          <div className="meero-chat-composer-surface rounded-[28px] px-4 pt-3 pb-2.5">
            <textarea
              ref={composerRef}
              rows={1}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value);
                resizeComposer();
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  submitText(draft);
                } else if (e.key === 'Escape') {
                  setSlashOpen(false);
                }
              }}
              placeholder="Type a message or / for actions…"
              aria-label="Message composer"
              className="w-full resize-none overflow-y-auto bg-transparent text-[15px] leading-6 text-[#0B1220] placeholder:text-[#0B1220]/50 focus:outline-none"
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
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#0B1220]/75 transition-colors hover:bg-black/8"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlashOpen((o) => !o)}
                  title="Slash commands (/)"
                  aria-label="Toggle slash commands"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#0B1220]/75 transition-colors hover:bg-black/8"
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
                      : 'text-[#0B1220]/75 hover:bg-black/8'
                  }`}
                >
                  {speech.listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>

                {sendMutation.isPending ? (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    aria-label="Stop generation"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#0B1220] text-white"
                  >
                    <Square className="h-3.5 w-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!draft.trim()}
                    onClick={() => submitText(draft)}
                    aria-label="Send message"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#0B1220] text-white transition-transform hover:scale-105 disabled:opacity-35"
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
