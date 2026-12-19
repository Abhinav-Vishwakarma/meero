'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Background, Controls, ReactFlow, type Edge, type Node } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Play, Plus } from 'lucide-react';
import React, { useState } from 'react';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  StatusBadge,
} from '@/components/shared-ui';
import { DashboardShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

interface WorkflowRow {
  id: string;
  name: string;
  description: string;
  triggerType: string;
  status: string;
  version: number;
  nodesJson: Node[];
  edgesJson: Edge[];
}

export default function WorkflowsPage(): React.ReactElement {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [simResult, setSimResult] = useState<string | null>(null);

  const query = useQuery({
    queryKey: queryKeys.workflows.all(),
    queryFn: () => apiFetch<{ items: WorkflowRow[] }>('/api/v1/workflows'),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch<WorkflowRow>('/api/v1/workflows', {
        method: 'POST',
        body: {
          name: `Firewall Workflow ${new Date().toLocaleTimeString()}`,
          description: 'Evaluates evidence, runs advisory signals, and executes simulated action.',
          triggerType: 'request_submitted',
          nodes: [
            { id: '1', type: 'input', position: { x: 40, y: 120 }, data: { label: 'Trigger: Request' } },
            { id: '2', position: { x: 260, y: 120 }, data: { label: 'Verify Evidence' } },
            { id: '3', position: { x: 480, y: 120 }, data: { label: 'Policy Engine' } },
            { id: '4', type: 'output', position: { x: 700, y: 120 }, data: { label: 'Simulated Action' } },
          ],
          edges: [
            { id: 'e1-2', source: '1', target: '2' },
            { id: 'e2-3', source: '2', target: '3' },
            { id: 'e3-4', source: '3', target: '4' },
          ],
        },
      }),
    onSuccess: (wf) => {
      setSelectedId(wf.id);
      void qc.invalidateQueries({ queryKey: queryKeys.workflows.all() });
    },
  });

  const simulateMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ stepsJson: Array<{ label: string; status: string }> }>(`/api/v1/workflows/${id}/simulate`, {
        method: 'POST',
      }),
    onSuccess: (res) => {
      setSimResult(`Simulated ${res.stepsJson.length} step(s) successfully (simulation-only mode).`);
    },
  });

  const items = query.data?.items ?? [];
  const activeWf = items.find((w) => w.id === selectedId) ?? items[0] ?? null;

  return (
    <DashboardShell title="Workflows">
      <PageHeader
        title="Workflow Automation"
        description="Visual policy-to-approval orchestration powered by React Flow. All actions remain simulated."
        actions={
          <button
            type="button"
            onClick={() => createMutation.mutate()}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-white"
            style={{ backgroundColor: 'var(--accent-primary)' }}
          >
            <Plus className="h-3.5 w-3.5" /> New Workflow
          </button>
        }
      />

      {query.isLoading ? (
        <LoadingState />
      ) : query.isError ? (
        <ErrorState message="Failed to load workflows." onRetry={() => void query.refetch()} />
      ) : items.length === 0 ? (
        <EmptyState title="No workflows yet" description="Create a workflow above to visualize and simulate steps." />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {items.map((wf) => (
              <button
                key={wf.id}
                type="button"
                onClick={() => {
                  setSelectedId(wf.id);
                  setSimResult(null);
                }}
                className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium"
                style={{
                  borderColor: activeWf?.id === wf.id ? 'var(--accent-primary)' : 'var(--border)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--text-primary)',
                }}
              >
                <span>{wf.name}</span>
                <StatusBadge status={wf.status} />
              </button>
            ))}
          </div>

          {activeWf && (
            <div
              className="rounded-[var(--radius-xl)] border overflow-hidden"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
            >
              <div
                className="flex items-center justify-between border-b px-4 py-3"
                style={{ borderColor: 'var(--border)' }}
              >
                <div>
                  <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    {activeWf.name} (v{activeWf.version})
                  </h3>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {activeWf.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => simulateMutation.mutate(activeWf.id)}
                  className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: 'var(--accent-primary)' }}
                >
                  <Play className="h-3.5 w-3.5" /> Simulate Run
                </button>
              </div>
              {simResult && (
                <div
                  className="border-b px-4 py-2 text-xs font-medium"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    backgroundColor: 'var(--status-approved-bg)',
                    color: 'var(--status-approved)',
                  }}
                >
                  {simResult}
                </div>
              )}
              <div className="h-96 w-full" style={{ backgroundColor: 'var(--bg)' }}>
                <ReactFlow nodes={activeWf.nodesJson} edges={activeWf.edgesJson} fitView>
                  <Background />
                  <Controls />
                </ReactFlow>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardShell>
  );
}
