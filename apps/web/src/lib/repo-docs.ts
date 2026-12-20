import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

export interface RepoDocEntry {
  slug: string[];
  href: string;
  group: string;
  title: string;
  relPath: string;
}

function getDocsRoot(): string | null {
  const candidates = [
    resolve(process.cwd(), '../../docs'),
    resolve(process.cwd(), 'docs'),
  ];
  for (const dir of candidates) {
    if (existsSync(dir)) return dir;
  }
  return null;
}

function humanizeFilename(name: string): string {
  return name
    .replace(/\.md$/i, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function walkMarkdown(root: string, current: string, out: RepoDocEntry[]): void {
  const entries = readdirSync(current, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(current, entry.name);
    if (entry.isDirectory()) {
      walkMarkdown(root, full, out);
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.md')) {
      const rel = relative(root, full).replace(/\\/g, '/');
      const noExt = rel.replace(/\.md$/i, '');
      const slug = noExt.split('/');
      const group = slug.length > 1 ? slug[0] ?? 'root' : 'root';
      out.push({
        slug,
        href: `/docs/${slug.map(encodeURIComponent).join('/')}`,
        group,
        title: humanizeFilename(entry.name),
        relPath: `docs/${rel}`,
      });
    }
  }
}

export function listAllRepoDocs(): RepoDocEntry[] {
  const root = getDocsRoot();
  if (!root) return [];
  const items: RepoDocEntry[] = [];
  walkMarkdown(root, root, items);
  return items.sort((a, b) => a.relPath.localeCompare(b.relPath));
}

export function readRepoDocContent(slugParts?: string[]): { entry: RepoDocEntry; content: string } | null {
  const root = getDocsRoot();
  if (!root) return null;

  const safeParts =
    slugParts && slugParts.length > 0
      ? slugParts.map((p) => decodeURIComponent(p))
      : ['README'];

  if (safeParts.some((p) => p.includes('..') || p.includes('/') || p.includes('\\'))) {
    return null;
  }

  const candidate = resolve(root, `${safeParts.join('/')}.md`);
  if (!candidate.startsWith(root) || !existsSync(candidate)) {
    return null;
  }

  const content = readFileSync(candidate, 'utf8');
  const rel = relative(root, candidate).replace(/\\/g, '/');
  const last = safeParts[safeParts.length - 1] ?? 'README';
  const group = safeParts.length > 1 ? safeParts[0] ?? 'root' : 'root';
  return {
    entry: {
      slug: safeParts,
      href: `/docs/${safeParts.map(encodeURIComponent).join('/')}`,
      group,
      title: humanizeFilename(last),
      relPath: `docs/${rel}`,
    },
    content,
  };
}
