import { ErrorEnvelopeSchema, type ErrorEnvelope } from '@meero/contracts';
import { useUiStore } from '@/stores/ui-store';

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

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? 'http://localhost:3001';

let clerkTokenGetter: (() => Promise<string | null>) | null = null;

export function setClerkTokenGetter(getter: (() => Promise<string | null>) | null): void {
  clerkTokenGetter = getter;
}

async function resolveAuthToken(explicit?: string | null): Promise<string | null> {
  if (explicit) return explicit;
  if (!clerkTokenGetter) return null;
  try {
    return await clerkTokenGetter();
  } catch {
    return null;
  }
}

/** Supplies the same Clerk token used by the typed API client to authenticated SSE consumers. */
export async function getApiAuthToken(): Promise<string | null> {
  return resolveAuthToken();
}

function buildBaseHeaders(token?: string | null): Record<string, string> {
  const correlationId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? `req_${crypto.randomUUID()}`
      : `req_${Date.now()}`;

  const headers: Record<string, string> = {
    'X-Request-Id': correlationId,
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  } else {
    // Default isolated demo session header strictly scoped on backend to isDemo=true org
    headers['X-Meero-Demo-Mode'] = 'true';
    try {
      const role = useUiStore.getState().activeDemoRole;
      if (role && role !== 'platform_super_admin') {
        headers['X-Meero-Demo-Role'] = role;
      }
    } catch {
      // Ignore outside browser/store context
    }
  }

  return headers;
}

async function handleErrorResponse(res: Response, fallbackCorrelationId?: string): Promise<never> {
  let parsedError: ErrorEnvelope | null = null;
  try {
    const json: unknown = await res.json();
    const check = ErrorEnvelopeSchema.safeParse(json);
    if (check.success) parsedError = check.data;
  } catch {
    // Non-JSON error body
  }

  throw new ApiClientError(
    res.status,
    parsedError?.error.code ?? 'INTERNAL_ERROR',
    parsedError?.error.message ?? `Request failed with status ${res.status}.`,
    parsedError?.error.correlationId ?? fallbackCorrelationId,
  );
}

export async function apiFetch<TResponse>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<TResponse> {
  const token = await resolveAuthToken(options.token);
  const headers = buildBaseHeaders(token);
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    signal: options.signal,
  });

  if (!res.ok) {
    return handleErrorResponse(res, headers['X-Request-Id']);
  }

  if (res.status === 204) {
    return undefined as TResponse;
  }

  return (await res.json()) as TResponse;
}

export async function apiUpload<TResponse>(
  path: string,
  formData: FormData,
  options: { token?: string | null; signal?: AbortSignal } = {},
): Promise<TResponse> {
  const token = await resolveAuthToken(options.token);
  const headers = buildBaseHeaders(token);
  const res = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers,
    body: formData,
    signal: options.signal,
  });

  if (!res.ok) {
    return handleErrorResponse(res, headers['X-Request-Id']);
  }

  return (await res.json()) as TResponse;
}

export async function apiDownload(path: string, fallbackFilename: string): Promise<void> {
  const token = await resolveAuthToken();
  const headers = buildBaseHeaders(token);
  const res = await fetch(`${API_BASE_URL}${path}`, { method: 'GET', headers });
  if (!res.ok) {
    return handleErrorResponse(res, headers['X-Request-Id']);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fallbackFilename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
