import Link from 'next/link';
import { notFound } from 'next/navigation';
import React from 'react';
import { MarkdownMessage } from '@/components/chat/markdown-message';
import { DocsSearchBox } from '@/components/docs-search';
import { BackButton } from '@/components/shared-ui';
import { PublicShell } from '@/components/shells';
import { listAllRepoDocs, readRepoDocContent, type RepoDocEntry } from '@/lib/repo-docs';

export const dynamic = 'force-dynamic';

export default async function PublicDocsPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<React.ReactElement> {
  const { slug } = await params;
  const allDocs = listAllRepoDocs();
  const doc = readRepoDocContent(slug);
  if (!doc) notFound();

  const grouped = new Map<string, RepoDocEntry[]>();
  for (const item of allDocs) {
    const list = grouped.get(item.group) ?? [];
    list.push(item);
    grouped.set(item.group, list);
  }

  return (
    <PublicShell>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 md:grid-cols-[270px_1fr]">
        <aside className="space-y-4 md:max-h-[calc(100vh-8rem)] md:overflow-y-auto md:pr-2" aria-label="Documentation navigation">
          <BackButton href="/assistant" label="Back to Assistant" />
          <DocsSearchBox />

          <nav className="space-y-4 pt-1">
            {Array.from(grouped.entries()).map(([group, items]) => (
              <div key={group} className="space-y-1">
                <p
                  className="px-2 text-[10px] font-semibold uppercase tracking-wider"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {group}
                </p>
                {items.map((item) => {
                  const active = item.relPath === doc.entry.relPath;
                  return (
                    <Link
                      key={item.relPath}
                      href={item.href}
                      className="block truncate rounded-[var(--radius-md)] px-2.5 py-1 text-xs transition-colors hover:bg-[var(--surface-hover)]"
                      style={{
                        backgroundColor: active ? 'var(--surface-elevated)' : 'transparent',
                        color: active ? 'var(--accent-primary)' : 'var(--text-secondary)',
                        fontWeight: active ? 600 : 400,
                      }}
                    >
                      {item.title}
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </aside>

        <article
          className="min-w-0 rounded-2xl border p-6 backdrop-blur-md space-y-4"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <header className="space-y-1 border-b pb-3" style={{ borderColor: 'var(--border)' }}>
            <p className="font-mono text-[11px] uppercase" style={{ color: 'var(--accent-primary)' }}>
              {doc.entry.relPath}
            </p>
          </header>
          <MarkdownMessage content={doc.content} docBasePath={doc.entry.relPath} />
        </article>
      </div>
    </PublicShell>
  );
}
