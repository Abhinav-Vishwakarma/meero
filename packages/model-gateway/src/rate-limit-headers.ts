export interface ParsedRateLimitInfo {
  retryAfterMs: number | undefined;
  remainingRequests: number | undefined;
  remainingTokens: number | undefined;
}

function parseDurationToMs(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().toLowerCase();
  if (/^\d+(\.\d+)?$/.test(trimmed)) {
    return Math.round(Number.parseFloat(trimmed) * 1000);
  }
  const match = /^(\d+(?:\.\d+)?)(ms|s|m)$/.exec(trimmed);
  if (!match) return undefined;
  const amount = Number.parseFloat(match[1] ?? '0');
  const unit = match[2];
  if (unit === 'ms') return Math.round(amount);
  if (unit === 's') return Math.round(amount * 1000);
  if (unit === 'm') return Math.round(amount * 60_000);
  return undefined;
}

/**
 * Parses standard & Groq rate-limit response headers (case-insensitive).
 */
export function parseRateLimitHeaders(
  headers: Record<string, string | undefined>,
): ParsedRateLimitInfo {
  const norm = new Map<string, string>();
  for (const [k, v] of Object.entries(headers)) {
    if (typeof v === 'string') norm.set(k.toLowerCase(), v);
  }

  const retryAfterMs =
    parseDurationToMs(norm.get('retry-after')) ??
    parseDurationToMs(norm.get('x-ratelimit-reset-requests')) ??
    parseDurationToMs(norm.get('x-ratelimit-reset-tokens'));

  const parseIntSafe = (val: string | undefined): number | undefined => {
    if (!val || !/^\d+$/.test(val.trim())) return undefined;
    return Number.parseInt(val.trim(), 10);
  };

  return {
    retryAfterMs,
    remainingRequests: parseIntSafe(norm.get('x-ratelimit-remaining-requests')),
    remainingTokens: parseIntSafe(norm.get('x-ratelimit-remaining-tokens')),
  };
}
