import { randomUUID } from 'node:crypto';
import {
  ExecutionEventSchema,
  type ExecutionEvent,
  type ExecutionEventStatus,
  type ExecutionEventType,
} from '@meero/contracts';

export interface RunEventStore {
  registerRun(runId: string, organizationId: string): Promise<void>;
  getRunOrganizationId(runId: string): Promise<string | null>;
  append(event: ExecutionEvent): Promise<void>;
  listAfter(runId: string, afterSequenceNo: number): Promise<ExecutionEvent[]>;
}

export class InMemoryRunEventStore implements RunEventStore {
  private readonly runOrgs = new Map<string, string>();
  private readonly eventsByRun = new Map<string, ExecutionEvent[]>();

  async registerRun(runId: string, organizationId: string): Promise<void> {
    this.runOrgs.set(runId, organizationId);
    if (!this.eventsByRun.has(runId)) {
      this.eventsByRun.set(runId, []);
    }
  }

  async getRunOrganizationId(runId: string): Promise<string | null> {
    return this.runOrgs.get(runId) ?? null;
  }

  async append(event: ExecutionEvent): Promise<void> {
    const list = this.eventsByRun.get(event.runId) ?? [];
    list.push(event);
    this.eventsByRun.set(event.runId, list);
  }

  async listAfter(runId: string, afterSequenceNo: number): Promise<ExecutionEvent[]> {
    const list = this.eventsByRun.get(runId) ?? [];
    return list.filter((e) => e.sequenceNo > afterSequenceNo);
  }
}

export type EventSubscriber = (event: ExecutionEvent) => void;

export interface PublishEventInput {
  runId: string;
  eventType: ExecutionEventType;
  status: ExecutionEventStatus;
  message: string;
  resourceRefs?: ExecutionEvent['resourceRefs'];
}

export class RunEventHub {
  private readonly sequences = new Map<string, number>();
  private readonly subscribers = new Map<string, Set<EventSubscriber>>();
  private readonly controllers = new Map<string, AbortController>();

  constructor(private readonly store: RunEventStore = new InMemoryRunEventStore()) {}

  async registerRun(runId: string, organizationId: string): Promise<AbortController> {
    await this.store.registerRun(runId, organizationId);
    const controller = new AbortController();
    this.controllers.set(runId, controller);
    return controller;
  }

  async getRunOrganizationId(runId: string): Promise<string | null> {
    return this.store.getRunOrganizationId(runId);
  }

  async publish(input: PublishEventInput): Promise<ExecutionEvent> {
    const nextSeq = (this.sequences.get(input.runId) ?? 0) + 1;
    this.sequences.set(input.runId, nextSeq);

    const candidate: ExecutionEvent = {
      eventId: randomUUID(),
      runId: input.runId,
      sequenceNo: nextSeq,
      eventType: input.eventType,
      timestamp: new Date().toISOString(),
      status: input.status,
      message: input.message,
      ...(input.resourceRefs ? { resourceRefs: input.resourceRefs } : {}),
    };

    const validated = ExecutionEventSchema.parse(candidate);
    await this.store.append(validated);

    const subs = this.subscribers.get(input.runId);
    if (subs) {
      for (const listener of subs) {
        listener(validated);
      }
    }

    return validated;
  }

  async listAfter(runId: string, afterSequenceNo: number): Promise<ExecutionEvent[]> {
    return this.store.listAfter(runId, afterSequenceNo);
  }

  subscribe(runId: string, listener: EventSubscriber): () => void {
    const set = this.subscribers.get(runId) ?? new Set<EventSubscriber>();
    set.add(listener);
    this.subscribers.set(runId, set);
    return () => {
      set.delete(listener);
      if (set.size === 0) {
        this.subscribers.delete(runId);
      }
    };
  }

  async cancelRun(runId: string, reason = 'Run cancelled by authorized user.'): Promise<boolean> {
    const controller = this.controllers.get(runId);
    if (controller && !controller.signal.aborted) {
      controller.abort(new Error(reason));
    }
    const orgId = await this.store.getRunOrganizationId(runId);
    if (!orgId) {
      return false;
    }
    await this.publish({
      runId,
      eventType: 'run.cancelled',
      status: 'cancelled',
      message: reason,
    });
    return true;
  }
}
