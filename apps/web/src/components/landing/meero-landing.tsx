'use client';

import { useAuth, useUser } from '@clerk/nextjs';
import { MeeroLogo } from '@meero/ui';
import {
  ArrowRight,
  CheckCircle2,
  Command,
  FileSearch,
  FlaskConical,
  Github,
  Lock,
  Mic,
  Paperclip,
  Scale,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { AgentFlowShowcase } from './agent-flow-showcase';
import { StarField } from './star-field';

const SAMPLE_PROMPTS = [
  'Evaluate a Day-21 customer refund request',
  'Reimburse my $185 client travel ticket',
  'What is our vendor bank change policy?',
];

const GITHUB_URL = 'https://github.com/Abhinav-Vishwakarma/meero';

function ClerkHeaderActions(): React.ReactElement {
  const { isSignedIn, isLoaded } = useAuth();
  const { user } = useUser();

  if (isLoaded && isSignedIn) {
    const label = user?.firstName || user?.primaryEmailAddress?.emailAddress || 'Account';
    return (
      <div className="flex items-center gap-2.5">
        <span className="hidden sm:inline-block rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md">
          {label}
        </span>
        <Link
          href="/assistant"
          className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#061024] shadow-sm transition-transform hover:scale-[1.02]"
        >
          Open Workspace
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2.5">
      <Link
        href="/sign-in"
        className="rounded-full px-3.5 py-1.5 text-xs font-medium text-white/85 transition-colors hover:text-white"
      >
        Sign In
      </Link>
      <Link
        href="/sign-in"
        className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#061024] shadow-sm transition-transform hover:scale-[1.02]"
      >
        Get Started
      </Link>
    </div>
  );
}

export function MeeroLanding(): React.ReactElement {
  const router = useRouter();
  const [heroInput, setHeroInput] = useState('');

  const handleHeroSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push('/sign-in');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#030712] text-white">
      {/* 1. Full-viewport electric-blue atmospheric hero with animated Canvas 2D star field */}
      <section className="relative min-h-[100svh] flex flex-col justify-center overflow-hidden meero-landing-hero-bg px-6 pb-16 pt-24">
        <StarField />
        <div className="pointer-events-none absolute inset-0 meero-landing-stars opacity-35" aria-hidden="true" />

        {/* Minimal floating top navigation */}
        <header className="absolute inset-x-0 top-0 z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
          <Link href="/" className="meero-focus-ring rounded-md">
            <MeeroLogo size={26} />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-[13px] font-medium text-white/80" aria-label="Primary">
            <a href="#product" className="transition-colors hover:text-white">Product</a>
            <a href="#showcase" className="transition-colors hover:text-white">Showcase</a>
            <a href="#security" className="transition-colors hover:text-white">Security</a>
            <Link href="/developer/judge" className="inline-flex items-center gap-1 transition-colors hover:text-white">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" /> Bulk Testing
            </Link>
            <Link href="/docs" className="transition-colors hover:text-white">Docs</Link>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub repository"
              className="inline-flex items-center gap-1 transition-colors hover:text-white"
            >
              <Github className="h-3.5 w-3.5" aria-hidden="true" /> GitHub
            </a>
          </nav>

          {Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) ? (
            <ClerkHeaderActions />
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                href="/sign-in"
                className="rounded-full px-3.5 py-1.5 text-xs font-medium text-white/85 transition-colors hover:text-white"
              >
                Sign In
              </Link>
              <Link
                href="/sign-in"
                className="rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#061024] shadow-sm transition-transform hover:scale-[1.02]"
              >
                Get Started
              </Link>
            </div>
          )}
        </header>

        {/* Centered hero content */}
        <div className="relative z-10 mx-auto w-full max-w-4xl text-center">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mb-7 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-[11px] font-medium text-white/90 backdrop-blur-md"
          >
            <Sparkles className="h-3 w-3 text-[#7DD3FC]" aria-hidden="true" />
            <span>Multi-source Evidence Evaluation and Risk Orchestration</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.05 }}
            className="text-4xl font-semibold tracking-[-0.035em] text-white sm:text-6xl lg:text-[68px] leading-[1.08] overflow-visible"
          >
            Verify{' '}
            <em className="inline-block pr-2 font-normal italic bg-gradient-to-r from-[#A5E1FF] via-white to-[#C5E9FF] bg-clip-text text-transparent">
              before
            </em>
            <br />
            you act.
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.12 }}
            className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base"
          >
            Meero turns company policies and verified business records into reliable,
            evidence-backed decisions — directly inside conversation.
          </motion.p>

          {/* Floating Hero Composer Preview */}
          <motion.form
            onSubmit={handleHeroSubmit}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18 }}
            className="mx-auto mt-10 max-w-2xl rounded-[24px] border border-white/60 bg-white/75 p-3 text-left shadow-[0_24px_70px_-15px_rgba(3,18,52,0.35)] backdrop-blur-xl"
          >
            <input
              type="text"
              value={heroInput}
              onChange={(e) => setHeroInput(e.target.value)}
              placeholder="Ask about a policy, evaluate a refund, or type / for actions..."
              aria-label="Preview request input"
              className="w-full bg-transparent px-3 pt-1 pb-3 text-sm text-[#0B1220] placeholder:text-[#475569] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#334155]">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 border border-slate-200/80">
                  <Paperclip className="h-3 w-3" aria-hidden="true" /> Evidence
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 border border-slate-200/80">
                  <Command className="h-3 w-3" aria-hidden="true" /> /refund
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2.5 py-1 border border-slate-200/80">
                  <Scale className="h-3 w-3" aria-hidden="true" /> Policy Engine
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#475569]" aria-hidden="true">
                  <Mic className="h-3.5 w-3.5" />
                </span>
                <button
                  type="submit"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#1D6FE2] text-white transition-transform hover:scale-105"
                  aria-label="Continue to assistant"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </motion.form>

          {/* Subtle clickable example chips */}
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {SAMPLE_PROMPTS.map((sample) => (
              <Link
                key={sample}
                href="/sign-in"
                className="rounded-full border border-[#0B1220]/10 bg-white/75 px-3 py-1 text-[11px] font-medium text-[#0F172A] backdrop-blur-sm transition-colors hover:bg-white"
              >
                {sample}
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Animated Agent Flow Showcase ("See Intelligence in Action") */}
      <AgentFlowShowcase />

      {/* 2. Near-white overview band matching Reference 1 */}
      <section id="product" className="bg-[#F5F8FC] text-[#0B1220] py-20 px-6">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-3xl font-semibold tracking-tight leading-tight sm:text-4xl">
              The <em className="font-normal italic text-[#1D6FE2]">chat-first</em>
              <br />
              decision platform
              <br />
              for modern teams
            </h2>
            <p className="text-sm leading-relaxed text-[#475569]">
              Keep everyday workflows conversational while deterministic rules,
              verified company records, and immutable policy versions enforce every boundary.
            </p>
            <Link
              href="/docs"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-[#0F172A] transition-colors hover:bg-slate-50"
            >
              Read documentation <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="lg:col-span-7 grid sm:grid-cols-2 gap-px bg-slate-200/80 border border-slate-200/80 rounded-2xl overflow-hidden">
            {[
              {
                icon: FileSearch,
                title: 'Company Knowledge',
                desc: 'Upload PDF, DOCX, TXT, or Markdown policies and retrieve exact cited sections.',
              },
              {
                icon: CheckCircle2,
                title: 'Verified Records',
                desc: 'Cross-check customers, transactions, employees, vendors, and invoices before acting.',
              },
              {
                icon: ShieldAlert,
                title: 'Deception Detection',
                desc: 'Separate persuasive claims from authoritative ledger facts and flag conflicts.',
              },
              {
                icon: Scale,
                title: 'Deterministic Outcomes',
                desc: 'Return approve, reject, request_info, or escalate with grounded evidence IDs.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="bg-[#F5F8FC] p-7 space-y-2.5">
                  <Icon className="h-4 w-4 text-[#1D6FE2]" aria-hidden="true" />
                  <h3 className="text-base font-semibold tracking-tight text-[#0B1220]">
                    {item.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#475569]">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Dark technical feature bento grid matching Reference 1's right side */}
      <section id="how-it-works" className="bg-[#040914] text-white py-24 px-6">
        <div className="mx-auto max-w-6xl space-y-12">
          <div className="grid gap-6 md:grid-cols-2 md:items-end">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              <em className="font-normal italic text-[#60B5FF]">Act faster</em> without
              <br />
              breaking policy
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
              Meero combines structured slash commands, live record lookup, immutable policy versioning,
              and evidence citations inside one clean workspace — with full Advanced Controls when needed.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Bento 1: Policy Memory & Versioning */}
            <div className="rounded-2xl border border-[#18243E] bg-[#070E1F] p-6 space-y-5">
              <div className="rounded-xl border border-[#1E2E4F] bg-[#0A1429] p-4 space-y-2.5 font-mono text-[11px]">
                <div className="flex items-center justify-between text-slate-300">
                  <span>POL-REF-001</span>
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-emerald-300">Active v2</span>
                </div>
                <div className="h-px bg-[#1E2E4F]" />
                <div className="flex justify-between text-slate-400">
                  <span>maxDaysSinceTransaction</span>
                  <span><span className="line-through text-rose-400 mr-2">14</span><span className="text-sky-300">30 days</span></span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>exceptionRegisterRequired</span>
                  <span className="text-emerald-300">true</span>
                </div>
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold">Policy Creation &amp; Editing</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Edit rules via plain conversation, preview exact old-vs-new diffs, and publish immutable versions synchronized with Qdrant.
                </p>
              </div>
            </div>

            {/* Bento 2: Quick Slash Actions (echoing Reference 1 Quick Actions) */}
            <div className="rounded-2xl border border-[#18243E] bg-[#070E1F] p-6 space-y-5">
              <div className="rounded-xl border border-[#1E2E4F] bg-[#0A1429] p-3 space-y-1 text-xs">
                <div className="px-2.5 py-1.5 text-[11px] text-slate-400 border-b border-[#1E2E4F] mb-1">
                  Search slash commands...
                </div>
                {[
                  { cmd: '/refund', desc: 'Evaluate customer refund with verified exceptions' },
                  { cmd: '/expense', desc: 'Submit reimbursement against active policy' },
                  { cmd: '/payment', desc: 'Verify vendor bank reference & invoice' },
                  { cmd: '/policy-edit', desc: 'Propose versioned policy rule changes' },
                ].map((c, idx) => (
                  <div
                    key={c.cmd}
                    className={`flex items-center justify-between rounded-lg px-2.5 py-2 ${
                      idx === 0 ? 'bg-[#1D6FE2]/20 border border-[#3B82F6]/30 text-white' : 'text-slate-300'
                    }`}
                  >
                    <div>
                      <span className="font-mono font-semibold text-[#7DD3FC]">{c.cmd}</span>
                      <span className="ml-2 text-[11px] text-slate-400 hidden sm:inline">{c.desc}</span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold">Chat-First Quick Actions</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Sixteen permission-aware slash commands render structured forms directly in chat with zero unnecessary AI calls.
                </p>
              </div>
            </div>

            {/* Bento 3: Deception Detection & Exception Semantics */}
            <div className="rounded-2xl border border-[#18243E] bg-[#070E1F] p-6 space-y-5">
              <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                {[
                  { label: 'No exception', outcome: 'reject', cls: 'text-rose-300 border-rose-500/30 bg-rose-500/10' },
                  { label: 'Valid extension', outcome: 'approve', cls: 'text-emerald-300 border-emerald-500/30 bg-emerald-500/10' },
                  { label: 'Register offline', outcome: 'request_info', cls: 'text-sky-300 border-sky-500/30 bg-sky-500/10' },
                  { label: 'Conflicting records', outcome: 'escalate', cls: 'text-purple-300 border-purple-500/30 bg-purple-500/10' },
                ].map((row) => (
                  <div key={row.label} className="rounded-xl border border-[#1E2E4F] bg-[#0A1429] p-3 space-y-1.5">
                    <p className="text-slate-400">{row.label}</p>
                    <span className={`inline-block rounded-full border px-2 py-0.5 font-mono font-semibold ${row.cls}`}>
                      {row.outcome}
                    </span>
                  </div>
                ))}
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-semibold">Evidence-Backed Decisions</h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Distinguishes absent records from unavailable registers and surfaces exact missing fields and citations.
                </p>
              </div>
            </div>

            {/* Bento 4: Security & Developer API */}
            <div id="security" className="rounded-2xl border border-[#18243E] bg-[#070E1F] p-6 space-y-5">
              <div className="rounded-xl border border-[#1E2E4F] bg-[#0A1429] p-4 font-mono text-[11px] text-slate-300 space-y-1 overflow-x-auto">
                <p className="text-slate-500">// Isolated Challenge Evaluation Endpoint</p>
                <p><span className="text-[#7DD3FC]">POST</span> /api/v1/challenge/evaluate</p>
                <p className="text-slate-400">{'{ "case_id": "...", "decision": "reject",'}</p>
                <p className="text-slate-400">{'  "reason_code": "REFUND_WINDOW_EXCEEDED",'}</p>
                <p className="text-slate-400">{'  "simulated": true }'}</p>
              </div>
              <div className="space-y-1">
                <h3 className="flex items-center gap-1.5 text-base font-semibold">
                  <ShieldCheck className="h-4 w-4 text-[#60B5FF]" aria-hidden="true" />
                  Secure Organizations &amp; Developer API
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Tenant isolation, RBAC, prompt-injection framing, Swagger OpenAPI, and simulation-only execution across every action.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Bottom electric-blue glowing horizon CTA + minimal footer */}
      <section className="meero-landing-bottom-horizon px-6 py-24 text-center">
        <div className="mx-auto max-w-2xl space-y-5">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-200/90">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Multi-tenant · Audit-logged · Simulated actions only
          </p>
          <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Start making verified decisions
          </h2>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/sign-in"
              className="rounded-full bg-white px-6 py-2.5 text-xs font-semibold text-[#061024] transition-transform hover:scale-[1.02]"
            >
              Open Workspace
            </Link>
            <Link
              href="/docs"
              className="rounded-full border border-white/25 bg-white/10 px-6 py-2.5 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20"
            >
              Explore Documentation
            </Link>
          </div>
        </div>
      </section>

      <footer className="bg-[#03060E] border-t border-[#141E33] px-6 py-8">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between text-xs text-slate-400">
          <div className="flex items-center gap-3">
            <MeeroLogo size={20} />
            <span>Verify before you act.</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <Link href="/sign-in" className="hover:text-white">Workspace</Link>
            <Link href="/docs" className="hover:text-white">Documentation</Link>
            <Link href="/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/terms" className="hover:text-white">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
