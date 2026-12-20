'use client';

import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/**
 * Safe streaming-compatible Markdown renderer for assistant responses.
 * Uses react-markdown + remark-gfm with zero raw HTML injection.
 */
export function MarkdownMessage({ content }: { content: string }): React.ReactElement {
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
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-[var(--accent-primary)] underline-offset-2 hover:opacity-80"
              style={{ color: 'var(--accent-primary)' }}
            >
              {children}
            </a>
          ),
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
