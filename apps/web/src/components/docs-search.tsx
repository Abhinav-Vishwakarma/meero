'use client';

import { Search } from 'lucide-react';
import Link from 'next/link';
import React, { useState } from 'react';

interface SearchResultItem {
  slug: string;
  title: string;
  description: string;
  category: string;
  href: string;
}

export function DocsSearchBox(): React.ReactElement {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [open, setOpen] = useState(false);

  const handleChange = async (value: string) => {
    setQuery(value);
    if (!value.trim()) {
      setResults([]);
      setOpen(false);
      return;
    }
    try {
      const res = await fetch(`/api/docs-search?q=${encodeURIComponent(value)}`);
      if (!res.ok) return;
      const data = (await res.json()) as { results: SearchResultItem[] };
      setResults(data.results);
      setOpen(true);
    } catch {
      // Fail gracefully without interrupting docs reading.
    }
  };

  return (
    <div className="relative">
      <div
        className="flex items-center gap-2 rounded-[var(--radius-md)] border px-3 py-1.5"
        style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
      >
        <Search className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => void handleChange(e.target.value)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Search public docs…"
          aria-label="Search Meero documentation"
          className="w-full bg-transparent text-xs focus:outline-none"
          style={{ color: 'var(--text-primary)' }}
        />
      </div>
      {open && (
        <div
          className="absolute left-0 right-0 z-30 mt-1.5 rounded-[var(--radius-md)] border p-1.5 shadow-sm"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
          role="listbox"
        >
          {results.length === 0 ? (
            <p className="px-2.5 py-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
              No matching documentation pages.
            </p>
          ) : (
            results.map((item) => (
              <Link
                key={item.slug}
                href={item.href}
                className="block rounded-[var(--radius-sm)] px-2.5 py-2 text-xs hover:opacity-90"
                style={{ color: 'var(--text-primary)' }}
              >
                <span className="font-medium">{item.title}</span>
                <span className="block text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  {item.category}
                </span>
              </Link>
            ))
          )}
        </div>
      )}
    </div>
  );
}
