import { ErrorEnvelopeSchema, type ErrorEnvelope } from '@meero/contracts';

export class ApiClientError extends Error {
  constructor(
    public readonly statusCode: number,
    public readonly code: string,
    message: string,
    public readonly correlationId?: string,
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
}

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? 'http://localhost:3001';

export async function apiFetch<TResponse>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<TResponse> {
  const correlationId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? `req_${crypto.randomUUID()}`
      : `req_${Date.now()}`;

  const headers: Record<string, string> = {
    'X-Request-Id': correlationId,
  };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers['Authorization'] = `Bearer ${options.token}`;
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });

  if (!res.ok) {
    let parsedError: ErrorEnvelope | null = null;
    try {
      const json: unknown = await res.json();
      const check = ErrorEnvelopeSchema.safeParse(json);
      if (check.success) parsedError = check.data;
    } catch {
      // Non-JSON error body; fall through to safe generic message.
    }

    throw new ApiClientError(
      res.status,
      parsedError?.error.code ?? 'INTERNAL_ERROR',
      parsedError?.error.message ?? `Request failed with status ${res.status}.`,
      parsedError?.error.correlationId ?? correlationId,
    );
  }

  return (await res.json()) as TResponse;
}
