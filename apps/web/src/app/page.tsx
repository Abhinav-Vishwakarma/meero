import { MeeroLogo } from '@meero/ui';
import { ArrowRight, ShieldCheck, Sparkles, Workflow } from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { PublicShell } from '@/components/shells';

export default function LandingPage(): React.ReactElement {
  return (
    <PublicShell>
      <section className="mx-auto max-w-5xl px-4 py-16 sm:py-24 text-center space-y-6">
        <div className="flex justify-center">
          <MeeroLogo size={48} showWordmark={false} />
        </div>
        <h1
          className="text-4xl sm:text-5xl font-semibold tracking-tight"
          style={{ color: 'var(--text-primary)' }}
        >
          Verify before you act.
        </h1>
        <p
          className="mx-auto max-w-2xl text-base sm:text-lg leading-relaxed"
          style={{ color: 'var(--text-secondary)' }}
        >
          <strong>Meero</strong> (Multi-source Evidence Evaluation and Risk Orchestration) is a
          universal AI Decision Firewall. Evaluate every request against active versioned policies
          and authoritative evidence before sensitive actions execute.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            href="/demo"
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold text-white"
            style={{ background: 'var(--brand-gradient)' }}
          >
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Try Demo Workspace
          </Link>
          <Link
            href="/assistant"
            className="inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-medium"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
              color: 'var(--text-primary)',
            }}
          >
            Open Assistant
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-4 pb-20 sm:grid-cols-3">
        {[
          {
            title: 'Deterministic Authority',
            body: 'LLMs extract claims and draft explanations; pure minor-unit policy rules decide outcomes.',
            Icon: ShieldCheck,
          },
          {
            title: 'Evidence-Backed Decisions',
            body: 'Missing records trigger request_info, equal-authority conflicts escalate — never blind approvals.',
            Icon: Workflow,
          },
          {
            title: 'Live Execution Activity',
            body: 'Genuine SSE milestones stream every verification step with zero fake progress or hidden reasoning.',
            Icon: Sparkles,
          },
        ].map(({ title, body, Icon }) => (
          <div
            key={title}
            className="rounded-[var(--radius-lg)] border p-5 space-y-2"
            style={{
              borderColor: 'var(--border)',
              backgroundColor: 'var(--surface)',
            }}
          >
            <Icon className="h-5 w-5" style={{ color: 'var(--accent-primary)' }} aria-hidden="true" />
            <h2 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              {title}
            </h2>
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {body}
            </p>
          </div>
        ))}
      </section>
    </PublicShell>
  );
}
