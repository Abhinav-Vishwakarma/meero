import { MeeroLogo } from '@meero/ui';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import React from 'react';
import { LandingNav } from '@/components/landing/landing-nav';
import {
  BentoFeaturesSection,
  DeveloperAndSecuritySections,
  InteractiveDemoSection,
  LandingHero,
  PairedCaseSection,
  PipelineSection,
  UseCasesSection,
} from '@/components/landing/landing-sections';

export default function LandingPage(): React.ReactElement {
  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--bg)' }}>
      <LandingNav />

      <main className="flex-1">
        <LandingHero />
        <PipelineSection />
        <BentoFeaturesSection />
        <UseCasesSection />
        <InteractiveDemoSection />
        <PairedCaseSection />
        <DeveloperAndSecuritySections />

        {/* Final CTA */}
        <section className="mx-auto max-w-4xl px-4 py-20 text-center space-y-5">
          <h2 className="text-3xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
            Ready to verify every consequential action?
          </h2>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Launch the assistant or explore simulated governance scenarios in the isolated demo workspace.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link
              href="/assistant"
              className="meero-focus-ring inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-white"
              style={{ background: 'var(--brand-gradient)' }}
            >
              Launch App
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/docs"
              className="meero-focus-ring inline-flex items-center gap-2 rounded-full border px-6 py-2.5 text-sm font-medium"
              style={{ borderColor: 'var(--border)', color: 'var(--text-primary)' }}
            >
              Explore Docs
            </Link>
          </div>
        </section>
      </main>

      {/* Professional multi-column footer */}
      <footer
        className="border-t py-12 px-4"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <div className="mx-auto grid max-w-6xl gap-8 sm:grid-cols-2 md:grid-cols-4 text-xs">
          <div className="space-y-2.5">
            <MeeroLogo size={24} />
            <p style={{ color: 'var(--text-secondary)' }}>
              Multi-source Evidence Evaluation and Risk Orchestration.
            </p>
            <p className="font-mono" style={{ color: 'var(--text-muted)' }}>
              Verify before you act.
            </p>
          </div>
          <div className="space-y-2">
            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Product</p>
            <ul className="space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
              <li><Link href="/assistant">Employee Assistant</Link></li>
              <li><Link href="/demo">Demo Workspace</Link></li>
              <li><Link href="/requests">My Requests</Link></li>
              <li><Link href="/evidence">My Evidence</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Developers</p>
            <ul className="space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
              <li><Link href="/docs">Documentation</Link></li>
              <li><Link href="/docs/api-reference">API Reference</Link></li>
              <li><Link href="/docs/architecture">Architecture</Link></li>
            </ul>
          </div>
          <div className="space-y-2">
            <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>Governance</p>
            <ul className="space-y-1.5" style={{ color: 'var(--text-secondary)' }}>
              <li><Link href="/docs/authentication">Auth &amp; RBAC</Link></li>
              <li><Link href="/docs/integrations">Integrations</Link></li>
              <li><Link href="/docs/getting-started">Getting Started</Link></li>
            </ul>
          </div>
        </div>
        <div
          className="mx-auto mt-10 max-w-6xl border-t pt-6 text-center text-[11px]"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
        >
          © 2026 Meero. All demo scenarios use fictional data and simulated actions.
        </div>
      </footer>
    </div>
  );
}
