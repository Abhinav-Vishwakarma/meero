import Link from 'next/link';
import React from 'react';
import { DashboardShell } from '@/components/shells';
import { DEMO_SCENARIOS } from '@/lib/demo-scenarios';

export default function RequestsPage(): React.ReactElement {
  return (
    <DashboardShell title="My Requests">
      <div
        className="overflow-x-auto rounded-[var(--radius-lg)] border"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <table className="w-full text-left text-sm">
          <thead
            className="border-b text-xs uppercase"
            style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}
          >
            <tr>
              <th className="px-4 py-3 font-medium">Scenario / Request</th>
              <th className="px-4 py-3 font-medium">Decision</th>
              <th className="px-4 py-3 font-medium">Risk</th>
              <th className="px-4 py-3 font-medium">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: 'var(--border)' }}>
            {DEMO_SCENARIOS.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3 font-medium" style={{ color: 'var(--text-primary)' }}>
                  {item.label}
                </td>
                <td className="px-4 py-3 font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                  {item.result.decision}
                </td>
                <td className="px-4 py-3 font-mono text-xs uppercase" style={{ color: 'var(--text-secondary)' }}>
                  {item.result.riskLevel}
                </td>
                <td className="px-4 py-3">
                  <Link
                    href={`/decisions/${item.id}`}
                    className="text-xs font-medium underline"
                    style={{ color: 'var(--accent-primary)' }}
                  >
                    Inspect
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </DashboardShell>
  );
}
