'use client';

import type { DecisionEvaluationOutput, ExecutionEvent } from '@meero/contracts';
import {
  DecisionSummaryCard,
  EvidenceVerificationCard,
  MEERO_MOTION,
  MeeroLogo,
  PolicyEvaluationCard,
} from '@meero/ui';
import { Paperclip, Send, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import React, { useState } from 'react';
import { useUiStore } from '@/stores/ui-store';
import { AgentActivityTimeline } from './agent-activity-timeline';

export interface DemoScenario {
  id: string;
  label: string;
  prompt: string;
  roleLabel: string;
  events: ExecutionEvent[];
  result: DecisionEvaluationOutput;
}

export interface ChatWorkbenchProps {
  scenarios: readonly DemoScenario[];
  welcomeTitle?: string;
  welcomeSubtitle?: string;
}

export function ChatWorkbench({
  scenarios,
  welcomeTitle = 'Verify before you act.',
  welcomeSubtitle = 'Submit a request with supporting evidence. Meero evaluates active policies and authoritative records before any action executes.',
}: ChatWorkbenchProps): React.ReactElement {
  const composerDraft = useUiStore((s) => s.composerDraft);
  const setComposerDraft = useUiStore((s) => s.setComposerDraft);
  const [selectedScenario, setSelectedScenario] = useState<DemoScenario | null>(
    scenarios[0] ?? null,
  );
  const [submittedText, setSubmittedText] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = composerDraft.trim();
    if (!trimmed) return;
    setSubmittedText(trimmed);
    setComposerDraft('');
    if (!selectedScenario && scenarios[0]) {
      setSelectedScenario(scenarios[0]);
    }
  };

  return (
    <div className="mx-auto flex h-full max-w-4xl flex-col px-4 py-6">
      <div className="flex-1 space-y-6 pb-8">
        <div className="flex flex-col items-center text-center space-y-3 py-4">
          <MeeroLogo size={40} showWordmark={false} />
          <h2 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            {welcomeTitle}
          </h2>
          <p className="max-w-xl text-sm" style={{ color: 'var(--text-secondary)' }}>
            {welcomeSubtitle}
          </p>
        </div>

        {/* AI Elements-style Suggestions */}
        <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Example scenarios">
          {scenarios.map((scenario) => {
            const active = selectedScenario?.id === scenario.id;
            return (
              <button
                key={scenario.id}
                type="button"
                onClick={() => {
                  setSelectedScenario(scenario);
                  setSubmittedText(scenario.prompt);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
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

        {selectedScenario && (
          <motion.div
            key={selectedScenario.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: MEERO_MOTION.duration.page, ease: MEERO_MOTION.ease }}
            className="space-y-4"
          >
            {/* User message bubble */}
            <div className="flex justify-end">
              <div
                className="max-w-xl rounded-[var(--radius-xl)] border px-4 py-2.5 text-sm"
                style={{
                  backgroundColor: 'var(--surface-elevated)',
                  borderColor: 'var(--border)',
                  color: 'var(--text-primary)',
                }}
              >
                {submittedText ?? selectedScenario.prompt}
              </div>
            </div>

            {/* Real SSE-compatible Activity Timeline */}
            <AgentActivityTimeline events={selectedScenario.events} defaultExpanded={false} />

            {/* Typed Decision Card */}
            <DecisionSummaryCard
              decision={selectedScenario.result.decision}
              reasonSummary={selectedScenario.result.reasonSummary}
              reasonCodes={selectedScenario.result.reasonCodes}
              riskLevel={selectedScenario.result.riskLevel}
              policyVersionIds={selectedScenario.result.policyVersionIds}
              evidenceVersionIds={selectedScenario.result.evidenceVersionIds}
              simulated={selectedScenario.result.simulatedAction.simulated}
            />

            {selectedScenario.result.ruleEvaluations.length > 0 && (
              <div className="grid gap-2 sm:grid-cols-2">
                {selectedScenario.result.ruleEvaluations.map((ev) => (
                  <PolicyEvaluationCard key={`${ev.policyCode}-${ev.ruleCode}`} evaluation={ev} />
                ))}
              </div>
            )}

            {selectedScenario.result.evidenceVersionIds.length > 0 && (
              <EvidenceVerificationCard
                evidence={{
                  versionId: selectedScenario.result.evidenceVersionIds[0] ?? '00000000-0000-4000-8000-000000000001',
                  sourceType: 'verified_upload',
                  scanStatus: 'verified',
                  label: 'Verified Supporting Evidence',
                  facts: { receiptPresent: true },
                }}
              />
            )}
          </motion.div>
        )}
      </div>

      {/* Floating Gemini-inspired Prompt Input */}
      <form
        onSubmit={handleSubmit}
        className="sticky bottom-3 rounded-[var(--radius-xl)] border p-2.5 shadow-sm"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
        }}
        aria-label="Submit decision request"
      >
        <div className="flex items-end gap-2">
          <button
            type="button"
            aria-label="Attach evidence file"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border"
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
            placeholder="Describe your request or attach supporting evidence…"
            aria-label="Request message"
            className="max-h-36 min-h-[36px] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm focus:outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
          <button
            type="submit"
            disabled={!composerDraft.trim()}
            aria-label="Send request"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white disabled:opacity-40"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </form>
    </div>
  );
}
