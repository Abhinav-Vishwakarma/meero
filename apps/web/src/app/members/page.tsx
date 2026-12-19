'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2 } from 'lucide-react';
import React, { useState } from 'react';
import { ErrorState, LoadingState, PageHeader, StatusBadge, formatMoney } from '@/components/shared-ui';
import { AdminShell } from '@/components/shells';
import { apiFetch } from '@/lib/api-client';
import { queryKeys } from '@/lib/query-keys';

export default function MembersPage(): React.ReactElement {
  const qc = useQueryClient();
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('employee');
  const [deptName, setDeptName] = useState('');
  const [lastToken, setLastToken] = useState<string | null>(null);

  const membersQ = useQuery({
    queryKey: queryKeys.org.members(),
    queryFn: () =>
      apiFetch<{
        items: Array<{
          userId: string;
          displayName: string;
          email: string;
          roleKey: string;
          approvalLimitMinor: number | null;
          currencyCode: string;
          status: string;
        }>;
      }>('/api/v1/members'),
  });
  const deptsQ = useQuery({
    queryKey: queryKeys.org.departments(),
    queryFn: () => apiFetch<{ items: Array<{ id: string; name: string; slug: string }> }>('/api/v1/departments'),
  });
  const invitesQ = useQuery({
    queryKey: queryKeys.org.invitations(),
    queryFn: () =>
      apiFetch<{ items: Array<{ id: string; email: string; roleKey: string; status: string }> }>('/api/v1/invitations'),
  });

  const inviteMut = useMutation({
    mutationFn: () =>
      apiFetch<{ acceptTokenOnce: string }>('/api/v1/invitations', {
        method: 'POST',
        body: { email: inviteEmail, roleKey: inviteRole },
      }),
    onSuccess: (res) => {
      setInviteEmail('');
      setLastToken(res.acceptTokenOnce);
      void qc.invalidateQueries({ queryKey: queryKeys.org.invitations() });
    },
  });

  const deptMut = useMutation({
    mutationFn: () =>
      apiFetch('/api/v1/departments', { method: 'POST', body: { name: deptName } }),
    onSuccess: () => {
      setDeptName('');
      void qc.invalidateQueries({ queryKey: queryKeys.org.departments() });
    },
  });

  const deleteDeptMut = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/v1/departments/${id}`, { method: 'DELETE' }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: queryKeys.org.departments() }),
  });

  if (membersQ.isLoading) return <AdminShell title="Members & Roles"><LoadingState /></AdminShell>;
  if (membersQ.isError) return <AdminShell title="Members & Roles"><ErrorState message="Failed to load members." /></AdminShell>;

  return (
    <AdminShell title="Members & Roles">
      <PageHeader
        title="Members, Departments & Invitations"
        description="Manage organization access, scoped roles, and minor-unit approval limits."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <div
            className="rounded-[var(--radius-xl)] border p-5 space-y-3"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Active Members
            </h3>
            <div className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
              {(membersQ.data?.items ?? []).map((m) => (
                <div key={m.userId} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
                  <div>
                    <p className="font-semibold" style={{ color: 'var(--text-primary)' }}>{m.displayName}</p>
                    <p style={{ color: 'var(--text-secondary)' }}>{m.email}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={m.roleKey} />
                    {m.approvalLimitMinor !== null && (
                      <span className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                        Limit: {formatMoney(m.approvalLimitMinor, m.currencyCode)}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div
            className="rounded-[var(--radius-xl)] border p-5 space-y-3"
            style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          >
            <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Invite Member
            </h3>
            <div className="flex flex-wrap gap-2">
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="colleague@company.com"
                className="flex-1 min-w-[180px] rounded-[var(--radius-md)] border px-3 py-1.5 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
              />
              <select
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value)}
                className="rounded-[var(--radius-md)] border px-3 py-1.5 text-xs"
                style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
              >
                <option value="employee">Employee</option>
                <option value="reviewer">Reviewer</option>
                <option value="policy_manager">Policy Manager</option>
                <option value="dept_manager">Dept Manager</option>
                <option value="auditor">Auditor</option>
                <option value="developer">Developer</option>
                <option value="org_admin">Admin</option>
              </select>
              <button
                type="button"
                disabled={!inviteEmail.trim()}
                onClick={() => inviteMut.mutate()}
                className="rounded-full px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
                style={{ backgroundColor: 'var(--accent-primary)' }}
              >
                Send Invite
              </button>
            </div>
            {lastToken && (
              <p className="font-mono text-[11px] break-all" style={{ color: 'var(--status-approved)' }}>
                Invitation token (shown once): {lastToken}
              </p>
            )}
            <div className="space-y-1 pt-2">
              {(invitesQ.data?.items ?? []).map((inv) => (
                <div key={inv.id} className="flex items-center justify-between text-xs">
                  <span>{inv.email} ({inv.roleKey})</span>
                  <StatusBadge status={inv.status} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <div
          className="rounded-[var(--radius-xl)] border p-5 space-y-3 h-fit"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <h3 className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
            Departments
          </h3>
          <div className="flex gap-2">
            <input
              value={deptName}
              onChange={(e) => setDeptName(e.target.value)}
              placeholder="New department"
              className="flex-1 rounded-[var(--radius-md)] border px-3 py-1.5 text-xs"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--bg)', color: 'var(--text-primary)' }}
            />
            <button
              type="button"
              disabled={!deptName.trim()}
              onClick={() => deptMut.mutate()}
              aria-label="Add department"
              className="rounded-[var(--radius-md)] px-2.5 py-1.5 text-white disabled:opacity-40"
              style={{ backgroundColor: 'var(--accent-primary)' }}
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
          <div className="space-y-1.5">
            {(deptsQ.data?.items ?? []).map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between rounded-[var(--radius-md)] border px-3 py-2 text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg)' }}
              >
                <span style={{ color: 'var(--text-primary)' }}>{d.name}</span>
                <button
                  type="button"
                  onClick={() => deleteDeptMut.mutate(d.id)}
                  aria-label={`Delete ${d.name}`}
                  style={{ color: 'var(--status-rejected)' }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
