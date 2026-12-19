import { NextRequest, NextResponse } from 'next/server';
import { searchPublicDocs } from '@/lib/docs-source';

export function GET(req: NextRequest): NextResponse {
  const q = req.nextUrl.searchParams.get('q') ?? '';
  const results = searchPublicDocs(q).map(({ slug, title, description, category }) => ({
    slug,
    title,
    description,
    category,
    href: slug === 'overview' ? '/docs' : `/docs/${slug}`,
  }));
  return NextResponse.json({ results });
}
