/**
 * Determines whether a failure is eligible for automatic Gemini -> Groq fallback.
 *
 * Eligible: rate limits (429), upstream outages (5xx), timeouts, transient network errors.
 * NOT eligible: validation errors, authz denials, prompt-injection blocks, unfavorable decisions.
 */
export function isEligibleForFallback(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const name = error.name.toLowerCase();
  const msg = error.message.toLowerCase();

  if (
    name === 'aborterror' ||
    name === 'timeouterror' ||
    msg.includes('timeout') ||
    msg.includes('timed out') ||
    msg.includes('rate limit') ||
    msg.includes('too many requests') ||
    msg.includes('429') ||
    msg.includes('500') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504') ||
    msg.includes('econnreset') ||
    msg.includes('fetch failed') ||
    msg.includes('service unavailable')
  ) {
    return true;
  }

  const statusCode = (error as { statusCode?: unknown }).statusCode;
  if (typeof statusCode === 'number') {
    return statusCode === 429 || (statusCode >= 500 && statusCode < 600);
  }

  return false;
}

export class GatewayError extends Error {
  public readonly code:
    | 'AI_INVALID_OUTPUT'
    | 'AI_TIMEOUT'
    | 'AI_PROVIDER_ERROR'
    | 'ALL_MODELS_EXHAUSTED';

  constructor(
    code: 'AI_INVALID_OUTPUT' | 'AI_TIMEOUT' | 'AI_PROVIDER_ERROR' | 'ALL_MODELS_EXHAUSTED',
    message: string,
  ) {
    super(message);
    this.name = 'GatewayError';
    this.code = code;
  }
}
