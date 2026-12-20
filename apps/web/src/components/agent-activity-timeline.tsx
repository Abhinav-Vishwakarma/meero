'use client';

import type { ExecutionEvent } from '@meero/contracts';
import { MEERO_MOTION } from '@meero/ui';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Loader2,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import React, { useState } from 'react';

export interface AgentActivityTimelineProps {
  events: readonly ExecutionEvent[];
  isActive?: boolean;
  onCancel?: () => void;
  defaultExpanded?: boolean;
}

export function AgentActivityTimeline({
  events,
  isActive = false,
  onCancel,
  defaultExpanded = true,
}: AgentActivityTimelineProps): React.ReactElement {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const latest = events[events.length - 1];
  const hasTerminalEvent = events.some(
    (event) =>
      event.eventType === 'decision.completed' ||
      event.eventType === 'run.failed' ||
      event.eventType === 'run.cancelled',
  );

  return (
    <section
      className="rounded-[var(--radius-lg)] border overflow-hidden"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: isActive ? 'var(--brand-indigo)' : 'var(--border)',
      }}
      aria-label="Agent execution activity timeline"
    >
      {isActive && <div className="meero-active-glow h-0.5 w-full" aria-hidden="true" />}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-medium"
          style={{ color: 'var(--text-primary)' }}
        >
          {expanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
          {isActive && (
            <Loader2
              className="h-3.5 w-3.5 shrink-0 animate-spin motion-reduce:animate-none"
              style={{ color: 'var(--brand-cyan)' }}
              aria-hidden="true"
            />
          )}
          <span className="truncate">
            {latest ? latest.message : isActive ? 'Connecting to event stream…' : 'No activity yet'}
          </span>
          <span
            className="ml-auto shrink-0 font-mono text-[11px]"
            style={{ color: 'var(--text-secondary)' }}
          >
            {events.length} {events.length === 1 ? 'event' : 'events'}
          </span>
        </button>

        {isActive && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-[var(--radius-sm)] border px-2 py-0.5 text-[11px] font-medium"
            style={{
              borderColor: 'var(--border)',
              color: 'var(--status-reject)',
            }}
          >
            Cancel
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {expanded && events.length > 0 && (
          <motion.ol
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: MEERO_MOTION.duration.component, ease: MEERO_MOTION.ease }}
            className="divide-y border-t"
            style={{ borderColor: 'var(--border)' }}
            aria-live="polite"
          >
            {events.map((ev) => {
              // Earlier milestones have no separate "completed" frame. Once a real terminal
              // event arrives, they are visibly settled instead of misleadingly spinning.
              const displayStatus =
                !isActive && hasTerminalEvent && ev.status === 'in_progress'
                  ? 'completed'
                  : ev.status;
              const Icon =
                displayStatus === 'completed'
                  ? CheckCircle2
                  : displayStatus === 'failed' || displayStatus === 'cancelled'
                    ? XCircle
                    : displayStatus === 'warning'
                      ? AlertTriangle
                      : Loader2;

              const color =
                displayStatus === 'completed'
                  ? 'var(--status-approve)'
                  : displayStatus === 'failed' || displayStatus === 'cancelled'
                    ? 'var(--status-reject)'
                    : displayStatus === 'warning'
                      ? 'var(--status-pending)'
                      : 'var(--status-info)';

              return (
                <li
                  key={ev.eventId}
                  className="flex items-start gap-2.5 px-3.5 py-2 text-xs"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <Icon
                    className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                      displayStatus === 'in_progress' ? 'animate-spin motion-reduce:animate-none' : ''
                    }`}
                    style={{ color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span style={{ color: 'var(--text-primary)' }}>{ev.message}</span>
                      <span className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                        #{ev.sequenceNo} · {ev.eventType}
                      </span>
                    </div>
                  </div>
                </li>
              );
            })}
          </motion.ol>
        )}
      </AnimatePresence>
    </section>
  );
}
