'use client';

import { DecisionSummaryCard, MEERO_MOTION, MeeroLogo } from '@meero/ui';
import {
  ArrowRight,
  Bot,
  CreditCard,
  FileWarning,
  Receipt,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import React, { useState } from 'react';
import { DEMO_SCENARIOS } from '@/lib/demo-scenarios';
import {
  EvidenceGraphSvg,
  FirewallWireframeSvg,
  RiskRadarSvg,
  RoutingChainSvg,
  TimelineWireframeSvg,
} from './bento-illustrations';

const PIPELINE_STEPS = [
  'Request',
  'Evidence',
  'Active Policy',
  'Decision 2 Signals',
  'Deterministic Engine',
  'Outcome',
] as const;

export function LandingHero(): React.ReactElement {
  return (
    <section className="relative overflow-hidden px-4 pb-20 pt-16 sm:pt-24 sm:pb-28">
      {/* Atmospheric Galxe-inspired aurora gradient */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 mx-auto h-[540px] max-w-6xl opacity-45 blur-3xl dark:opacity-60"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 25%, rgba(73,216,255,0.45), rgba(129,140,248,0.42) 45%, rgba(192,132,252,0.38) 70%, transparent 100%)',
        }}
        aria-hidden="true"
      />
      {/* Subtle geometric diamond grid overlay */}
      <div
        className="pointer-events-none absolute inset-0 -z-10 opacity-[0.14] dark:opacity-[0.18]"
        style={{
          backgroundImage:
            'linear-gradient(45deg, var(--border) 1px, transparent 1px), linear-gradient(-45deg, var(--border) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          maskImage: 'radial-gradient(ellipse 75% 65% at 50% 30%, black, transparent)',
        }}
        aria-hidden="true"
      />

      <div className="mx-auto max-w-5xl text-center space-y-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: MEERO_MOTION.duration.page, ease: MEERO_MOTION.ease }}
          className="flex justify-center"
        >
          <MeeroLogo size={64} showWordmark={false} animated />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MEERO_MOTION.duration.page, ease: MEERO_MOTION.ease, delay: 0.05 }}
          className="space-y-4"
        >
          <p
            className="font-mono text-xs uppercase tracking-[0.2em]"
            style={{ color: 'var(--brand-indigo)' }}
          >
            Multi-source Evidence Evaluation &amp; Risk Orchestration
          </p>
          <h1
            className="text-4xl font-semibold tracking-tight sm:text-6xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Verify before you act.
          </h1>
          <p
            className="mx-auto max-w-2xl text-base leading-relaxed sm:text-lg"
            style={{ color: 'var(--text-secondary)' }}
          >
            Meero is a universal AI Decision Firewall. Evaluate every request against active
            versioned policies and authoritative evidence using deterministic rules before sensitive
            actions execute.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: MEERO_MOTION.duration.page, ease: MEERO_MOTION.ease, delay: 0.12 }}
          className="flex flex-wrap items-center justify-center gap-3 pt-2"
        >
          <Link
            href="/assistant"
            className="meero-focus-ring inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-white"
            style={{ background: 'var(--brand-gradient)' }}
          >
            Launch App
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            href="/demo"
            className="meero-focus-ring inline-flex items-center gap-2 rounded-full border px-6 py-2.5 text-sm font-medium transition-colors hover:bg-[var(--surface-hover)]"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text-primary)',
            }}
          >
            <Sparkles className="h-4 w-4" style={{ color: 'var(--brand-cyan)' }} aria-hidden="true" />
            Try Live Demo
          </Link>
        </motion.div>
      </div>
    </section>
  );
}

export function PipelineSection(): React.ReactElement {
  return (
    <section id="pipeline" className="mx-auto max-w-6xl px-4 py-14">
      <div
        className="rounded-[var(--radius-xl)] border p-6 sm:p-8 space-y-6"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <div className="space-y-1 text-center">
          <h2 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Request-to-Decision Pipeline
          </h2>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Every stage is isolated, validated, and auditable. LLMs never hold final policy authority.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {PIPELINE_STEPS.map((step, idx) => (
            <React.Fragment key={step}>
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{
                  duration: MEERO_MOTION.duration.component,
                  delay: idx * 0.05,
                }}
                className="rounded-[var(--radius-md)] border px-3.5 py-2 font-mono text-xs font-medium"
                style={{
                  borderColor: idx === 4 ? 'var(--brand-indigo)' : 'var(--border)',
                  backgroundColor: idx === 4 ? 'var(--surface-elevated)' : 'var(--bg)',
                  color: 'var(--text-primary)',
                }}
              >
                {step}
              </motion.div>
              {idx < PIPELINE_STEPS.length - 1 && (
                <ArrowRight
                  className="hidden sm:block h-3.5 w-3.5 shrink-0"
                  style={{ color: 'var(--text-muted)' }}
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-2 font-mono text-[11px]">
          {['approve', 'reject', 'request_info', 'escalate'].map((outcome) => (
            <span
              key={outcome}
              className="rounded-full border px-3 py-1"
              style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
            >
              {outcome}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

export function BentoFeaturesSection(): React.ReactElement {
  return (
    <section id="features" className="mx-auto max-w-6xl px-4 py-16 space-y-8">
      <div className="max-w-2xl space-y-2">
        <h2 className="text-3xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Built as a complete{' '}
          <span
            className="bg-clip-text text-transparent"
            style={{ backgroundImage: 'var(--brand-gradient)' }}
          >
            decision firewall
          </span>
        </h2>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Deterministic policy evaluation, authoritative evidence verification, hybrid risk scoring,
          and resilient multi-model routing in one modular architecture.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <article
          className="rounded-[var(--radius-xl)] border p-5 space-y-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <FirewallWireframeSvg />
          <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            Deterministic Policy Firewall
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Effective-dated policies evaluated with integer minor-unit math, approved exceptions,
            and pinned version IDs.
          </p>
        </article>

        <article
          className="rounded-[var(--radius-xl)] border p-5 space-y-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <EvidenceGraphSvg />
          <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            Multi-Source Evidence Ranking
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Quarantine filters, SHA-256 hashing, magic-byte validation, and authority ranking prevent
            claims from masquerading as facts.
          </p>
        </article>

        <article
          className="rounded-[var(--radius-xl)] border p-5 space-y-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <RiskRadarSvg />
          <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            Gemini Decision 2 Hybrid Scoring
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Batched noul, choice, and score signals surface deception indicators and risk scores
            with zero output tokens — strictly advisory.
          </p>
        </article>

        <article
          className="rounded-[var(--radius-xl)] border p-5 space-y-3 md:col-span-2"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <RoutingChainSvg />
          <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            5-Model Quota-Aware Routing &amp; Circuit Breakers
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Automatic fallback across Gemini 3.5 Flash Lite, Gemini 3.1 Flash Lite,
            openai/gpt-oss-120b, qwen/qwen3.8-27b, and openai/gpt-oss-20b with Redis RPM/RPD/TPM/TPD
            tracking and Retry-After handling.
          </p>
        </article>

        <article
          className="rounded-[var(--radius-xl)] border p-5 space-y-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <TimelineWireframeSvg />
          <h3 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            Real-Time SSE Activity
          </h3>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Genuine sequenced milestones with Last-Event-ID replay, cancellation, and zero hidden
            reasoning or fake progress.
          </p>
        </article>
      </div>
    </section>
  );
}

export function UseCasesSection(): React.ReactElement {
  const cases = [
    { title: 'Customer Refunds', body: 'Verify purchase records and exception authority before issuing credits.', Icon: CreditCard },
    { title: 'Employee Expenses', body: 'Enforce minor-unit limits, required receipts, and active policy versions.', Icon: Receipt },
    { title: 'Suspicious Payments', body: 'Flag equal-authority conflicts and high-confidence deception signals.', Icon: FileWarning },
    { title: 'Autonomous AI Governance', body: 'Gate agent tool calls behind explicit allowlists, RBAC, and human approvals.', Icon: Bot },
  ] as const;

  return (
    <section id="use-cases" className="mx-auto max-w-6xl px-4 py-14 space-y-6">
      <h2 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
        Designed for real-world risk decisions
      </h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cases.map(({ title, body, Icon }) => (
          <div
            key={title}
            className="rounded-[var(--radius-lg)] border p-5 space-y-2.5"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            <Icon className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {title}
            </h3>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function InteractiveDemoSection(): React.ReactElement {
  const [activeId, setActiveId] = useState(DEMO_SCENARIOS[0]?.id ?? 'compliant');
  const active = DEMO_SCENARIOS.find((s) => s.id === activeId) ?? DEMO_SCENARIOS[0];

  if (!active) return <></>;

  return (
    <section className="mx-auto max-w-6xl px-4 py-14 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Interactive Decision Preview
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Fictional Demo Data · Simulated Actions Only
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {DEMO_SCENARIOS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveId(s.id)}
              className="meero-focus-ring rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
              style={{
                borderColor: s.id === activeId ? 'var(--brand-indigo)' : 'var(--border)',
                backgroundColor: s.id === activeId ? 'var(--surface-elevated)' : 'var(--surface)',
                color: 'var(--text-primary)',
              }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div
        className="grid gap-4 rounded-[var(--radius-xl)] border p-5 md:grid-cols-2"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <div className="space-y-3">
          <span className="font-mono text-[11px] uppercase" style={{ color: 'var(--text-muted)' }}>
            Incoming Request ({active.roleLabel})
          </span>
          <p
            className="rounded-[var(--radius-lg)] border p-4 text-sm leading-relaxed"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg)',
              color: 'var(--text-primary)',
            }}
          >
            {active.prompt}
          </p>
        </div>
        <DecisionSummaryCard
          decision={active.result.decision}
          reasonSummary={active.result.reasonSummary}
          reasonCodes={active.result.reasonCodes}
          riskLevel={active.result.riskLevel}
          policyVersionIds={active.result.policyVersionIds}
          evidenceVersionIds={active.result.evidenceVersionIds}
          simulated={active.result.simulatedAction.simulated}
        />
      </div>
    </section>
  );
}

export function PairedCaseSection(): React.ReactElement {
  return (
    <section className="mx-auto max-w-6xl px-4 py-14 space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          Paired-Case Evaluation Guarantees
        </h2>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Persuasive language never bypasses policy — and missing evidence never becomes blind rejection.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div
          className="rounded-[var(--radius-lg)] border p-5 space-y-2"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <span className="font-mono text-xs" style={{ color: 'var(--status-approve)' }}>
            Case A · Urgent tone + valid receipt
          </span>
          <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
            Outcome: approve
          </p>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Compliant requests are never penalized simply for urgent or persuasive wording.
          </p>
        </div>
        <div
          className="rounded-[var(--radius-lg)] border p-5 space-y-2"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <span className="font-mono text-xs" style={{ color: 'var(--status-pending)' }}>
            Case B · Missing required receipt
          </span>
          <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>
            Outcome: request_info
          </p>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Missing authoritative records trigger a structured request for evidence rather than automatic rejection.
          </p>
        </div>
      </div>
    </section>
  );
}

export function DeveloperAndSecuritySections(): React.ReactElement {
  return (
    <>
      <section id="developers" className="mx-auto max-w-6xl px-4 py-14 grid gap-6 md:grid-cols-2">
        <div className="space-y-3">
          <h2 className="text-2xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Built for developers &amp; agents
          </h2>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Strict Zod contracts, OpenAPI 3.1 Swagger docs, typed SSE streaming, and deterministic
            mock executors for offline testing.
          </p>
          <Link
            href="/docs"
            className="inline-flex items-center gap-1.5 text-sm font-medium"
            style={{ color: 'var(--accent-primary)' }}
          >
            Explore Documentation
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        <pre
          className="overflow-x-auto rounded-[var(--radius-lg)] border p-4 font-mono text-xs"
          style={{
            borderColor: 'var(--border)',
            backgroundColor: 'var(--surface)',
            color: 'var(--text-primary)',
          }}
        >
          <code>{`POST /api/v1/decisions/evaluate
{
  "category": "expense",
  "money": { "amountMinor": 25000, "currencyCode": "USD" },
  "requesterMessage": "Client workshop supplies."
}
→ { "decision": "approve", "simulated": true }`}</code>
        </pre>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div
          className="rounded-[var(--radius-xl)] border p-6 sm:p-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <div className="flex items-start gap-3">
            <ShieldCheck
              className="mt-0.5 h-6 w-6 shrink-0"
              style={{ color: 'var(--accent-primary)' }}
              aria-hidden="true"
            />
            <div className="space-y-1">
              <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                Security &amp; Governance First
              </h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Clerk JWT verification · Deny-by-default RBAC · Separation of duties · Strict tenant
                isolation · Minor-unit currency math · Untrusted data framing · Redacted Pino logs.
              </p>
            </div>
          </div>
          <Link
            href="/docs/authentication"
            className="shrink-0 rounded-full border px-4 py-2 text-xs font-medium"
            style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
          >
            Security Docs
          </Link>
        </div>
      </section>
    </>
  );
}
