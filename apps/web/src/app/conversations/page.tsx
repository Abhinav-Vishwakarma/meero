import Link from 'next/link';
import React from 'react';
import { ConversationalShell } from '@/components/shells';

export default function ConversationsPage(): React.ReactElement {
  return (
    <ConversationalShell title="Conversation History">
      <div className="mx-auto max-w-4xl p-6 space-y-4">
        <div
          className="rounded-[var(--radius-lg)] border p-8 text-center space-y-3"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <h2 className="text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
            No saved conversations yet
          </h2>
          <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
            Start a new request in the Employee Assistant or test scenarios in the Demo Workspace.
          </p>
          <Link
            href="/assistant"
            className="inline-flex rounded-full px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            Start Request
          </Link>
        </div>
      </div>
    </ConversationalShell>
  );
}
