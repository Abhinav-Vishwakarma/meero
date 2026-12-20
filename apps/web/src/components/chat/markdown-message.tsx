'use client';

import Link from 'next/link';
import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

function resolveDocHref(href: string | undefined, docBasePath?: string): { href: string; external: boolean } | null {
  if (!href) return null;
  if (href.startsWith('#')) return { href, external: false };
  if (/^(https?:|mailto:|tel:)/i.test(href)) return { href, external: true };
  if (!docBasePath) return { href, external: href.startsWith('/') ? false : true };

  // Split optional #hash and ?query
  const hashIdx = href.indexOf('#');
  const hash = hashIdx >= 0 ? href.slice(hashIdx) : '';
  const withoutHash = hashIdx >= 0 ? href.slice(0, hashIdx) : href;

  // Resolve relative path against docBasePath (e.g. "docs/hackathon/BULK_TESTING_GUIDE.md")
  const baseDir = docBasePath.replace(/^docs\//, '').split('/').slice(0, -1);
  const segments = withoutHash.startsWith('/')
    ? withoutHash.replace(/^\/docs\/?/, '').replace(/^\//, '').split('/')
    : [...baseDir, ...withoutHash.split('/')];

  const resolved: string[] = [];
  for (const seg of segments) {
    if (!seg || seg === '.') continue;
    if (seg === '..') {
      resolved.pop();
    } else {
      resolved.push(seg);
    }
  }

  if (resolved.length === 0) return { href: `/docs${hash}`, external: false };
  const lastIdx = resolved.length - 1;
  const last = resolved[lastIdx];
  if (last && last.endsWith('.md')) {
    resolved[lastIdx] = last.slice(0, -3);
  }

  const joined = resolved.join('/');
  if (joined === 'README') return { href: `/docs${hash}`, external: false };
  // If path clearly points outside docs (e.g. ../../examples/ or ../../PROMPTS.md), link to GitHub
  if (withoutHash.includes('../../examples/') || withoutHash.endsWith('PROMPTS.md')) {
    return { href: `https://github.com/Abhinav-Vishwakarma/meero/blob/main/${withoutHash.replace(/^(\.\.\/)+/, '')}${hash}`, external: true };
  }
  return { href: `/docs/${resolved.map(encodeURIComponent).join('/')}${hash}`, external: false };
}

/**
 * Safe streaming-compatible Markdown renderer for assistant responses and public docs.
 * Uses react-markdown + remark-gfm with zero raw HTML injection.
 */
export function MarkdownMessage({
  content,
  docBasePath,
}: {
  content: string;
  docBasePath?: string;
}): React.ReactElement {
  return (
    <div
      className="meero-markdown text-[13.5px] leading-[1.68] space-y-3"
      style={{ color: 'var(--text-primary)' }}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ children }) => (
            <h1 className="mt-4 mb-1.5 text-lg font-semibold tracking-tight">{children}</h1>
          ),
          h2: ({ children }) => (
            <h2 className="mt-3.5 mb-1 text-[15px] font-semibold tracking-tight">{children}</h2>
          ),
          h3: ({ children }) => (
            <h3 className="mt-3 mb-1 text-sm font-semibold">{children}</h3>
          ),
          p: ({ children }) => <p className="leading-[1.68]">{children}</p>,
          strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
          em: ({ children }) => <em className="italic">{children}</em>,
          ul: ({ children }) => (
            <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>
          ),
          li: ({ children }) => <li className="leading-[1.6]">{children}</li>,
          blockquote: ({ children }) => (
            <blockquote
              className="my-2 border-l-2 pl-3.5 italic opacity-85"
              style={{ borderColor: 'var(--accent-primary)' }}
            >
              {children}
            </blockquote>
          ),
          hr: () => <hr className="my-3 border-t" style={{ borderColor: 'var(--border)' }} />,
          a: ({ href, children }) => {
            const target = resolveDocHref(href, docBasePath);
            if (!target) return <span>{children}</span>;
            if (!target.external) {
              return (
                <Link
                  href={target.href}
                  className="underline decoration-[var(--accent-primary)] underline-offset-2 hover:opacity-80"
                  style={{ color: 'var(--accent-primary)' }}
                >
                  {children}
                </Link>
              );
            }
            return (
              <a
                href={target.href}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-[var(--accent-primary)] underline-offset-2 hover:opacity-80"
                style={{ color: 'var(--accent-primary)' }}
              >
                {children}
              </a>
            );
          },
          table: ({ children }) => (
            <div className="my-2 overflow-x-auto rounded-xl border" style={{ borderColor: 'var(--border)' }}>
              <table className="w-full text-left text-xs">{children}</table>
            </div>
          ),
          thead: ({ children }) => (
            <thead
              className="border-b text-[11px] font-semibold uppercase tracking-wide"
              style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface-elevated)' }}
            >
              {children}
            </thead>
          ),
          th: ({ children }) => <th className="px-3 py-2">{children}</th>,
          td: ({ children }) => (
            <td className="border-t px-3 py-2" style={{ borderColor: 'var(--border-subtle)' }}>
              {children}
            </td>
          ),
          code: ({ className, children }) => {
            const isBlock = Boolean(className?.includes('language-'));
            if (isBlock) {
              return (
                <pre
                  className="my-2 overflow-x-auto rounded-xl border p-3 font-mono text-[12px] leading-relaxed"
                  style={{
                    borderColor: 'var(--border)',
                    backgroundColor: 'var(--surface-elevated)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <code>{children}</code>
                </pre>
              );
            }
            return (
              <code
                className="rounded px-1.5 py-0.5 font-mono text-[12px]"
                style={{ backgroundColor: 'var(--surface-elevated)', color: 'var(--accent-primary)' }}
              >
                {children}
              </code>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
