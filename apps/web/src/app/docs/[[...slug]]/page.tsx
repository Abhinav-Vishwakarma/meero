import Link from 'next/link';
import { notFound } from 'next/navigation';
import React from 'react';
import { DocsSearchBox } from '@/components/docs-search';
import { PublicShell } from '@/components/shells';
import { findPublicDoc, PUBLIC_DOCS } from '@/lib/docs-source';

export function generateStaticParams(): Array<{ slug: string[] }> {
  return [{ slug: [] }, ...PUBLIC_DOCS.filter((d) => d.slug !== 'overview').map((d) => ({ slug: [d.slug] }))];
}

export default async function PublicDocsPage({
  params,
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<React.ReactElement> {
  const { slug } = await params;
  const doc = findPublicDoc(slug);
  if (!doc) notFound();

  return (
    <PublicShell>
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-[240px_1fr]">
        <aside className="space-y-4" aria-label="Documentation navigation">
          <DocsSearchBox />
          <nav className="space-y-1">
            {PUBLIC_DOCS.map((item) => {
              const href = item.slug === 'overview' ? '/docs' : `/docs/${item.slug}`;
              const active = item.slug === doc.slug;
              return (
                <Link
                  key={item.slug}
                  href={href}
                  className="block rounded-[var(--radius-md)] px-3 py-1.5 text-sm transition-colors"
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
          </nav>
        </aside>

        <article className="space-y-6">
          <header className="space-y-2 border-b pb-4" style={{ borderColor: 'var(--border)' }}>
            <p className="font-mono text-xs uppercase" style={{ color: 'var(--accent-primary)' }}>
              {doc.category}
            </p>
            <h1 className="text-3xl font-semibold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              {doc.title}
            </h1>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              {doc.description}
            </p>
          </header>

          {doc.sections.map((section) => (
            <section key={section.heading} className="space-y-2">
              <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>
                {section.heading}
              </h2>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                {section.body}
              </p>
              {section.code && (
                <pre
                  className="overflow-x-auto rounded-[var(--radius-md)] border p-4 font-mono text-xs"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'var(--surface)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <code>{section.code}</code>
                </pre>
              )}
            </section>
          ))}
        </article>
      </div>
    </PublicShell>
  );
}
