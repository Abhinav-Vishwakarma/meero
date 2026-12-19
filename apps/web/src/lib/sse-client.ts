import { ExecutionEventSchema, type ExecutionEvent } from '@meero/contracts';

/**
 * Pure SSE frame parser + monotonic sequenceNo deduplicator.
 * Guarantees no duplicate or out-of-order rewind events appear in the timeline.
 */
export function parseSseEventData(rawData: string): ExecutionEvent | null {
  try {
    const parsedJson: unknown = JSON.parse(rawData);
    const result = ExecutionEventSchema.safeParse(parsedJson);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

export function mergeExecutionEvents(
  existing: readonly ExecutionEvent[],
  incoming: ExecutionEvent,
): ExecutionEvent[] {
  const maxSeen = existing.reduce((max, ev) => Math.max(max, ev.sequenceNo), 0);
  if (incoming.sequenceNo <= maxSeen) {
    return [...existing];
  }
  return [...existing, incoming];
}

export interface StreamRunEventsOptions {
  apiBaseUrl: string;
  runId: string;
  token: string;
  lastEventId?: number;
  signal: AbortSignal;
  onEvent: (event: ExecutionEvent) => void;
  onError?: (err: unknown) => void;
}

export async function streamRunEvents(options: StreamRunEventsOptions): Promise<void> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${options.token}`,
    Accept: 'text/event-stream',
  };
  if (options.lastEventId !== undefined && options.lastEventId > 0) {
    headers['Last-Event-ID'] = String(options.lastEventId);
  }

  try {
    const res = await fetch(`${options.apiBaseUrl.replace(/\/$/, '')}/api/v1/runs/${options.runId}/events`, {
      method: 'GET',
      headers,
      signal: options.signal,
    });
    if (!res.ok || !res.body) {
      throw new Error(`SSE stream failed with status ${res.status}.`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const frames = buffer.split('\n\n');
      buffer = frames.pop() ?? '';

      for (const frame of frames) {
        if (!frame || frame.startsWith(':')) continue;
        const dataLine = frame
          .split('\n')
          .find((line) => line.startsWith('data:'));
        if (!dataLine) continue;
        const raw = dataLine.slice('data:'.length).trim();
        const event = parseSseEventData(raw);
        if (event) options.onEvent(event);
      }
    }
  } catch (err: unknown) {
    if (!options.signal.aborted) {
      options.onError?.(err);
    }
  }
}
