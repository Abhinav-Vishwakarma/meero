import { randomUUID } from 'node:crypto';
import {
  ChallengeEvaluateOutputSchema,
  JudgeBulkPayloadSchema,
  type ChallengeEvaluateOutput,
  type JudgeBulkCase,
  type JudgeBulkPayload,
  type JudgeExpectedResult,
} from '@meero/contracts';
import { z } from 'zod';
import type { AppDependencies } from '../types.js';
import { evaluateJudgeCase } from './judge-evaluator.js';

const DISPATCH_INTERVAL_MS = 3_000;
const CASE_TIMEOUT_MS = 30_000;
const JOB_TTL_SECONDS = 24 * 60 * 60;
const LOCK_TTL_SECONDS = 15 * 60;
const ACTIVE_LOCK_KEY = 'judge-bulk:active-job';

const StoredCaseSchema = z.object({
  request: z.unknown(),
  expected: z
    .object({
      decision: z.enum(['approve', 'reject', 'request_info', 'escalate']).optional(),
      reasonCode: z.string().min(1).max(80).optional(),
      evidenceIds: z.array(z.string().min(1).max(120)).max(150).optional(),
    })
    .strict()
    .optional(),
  status: z.enum(['queued', 'processing', 'completed', 'failed', 'timed_out']),
  output: ChallengeEvaluateOutputSchema.optional(),
  latencyMs: z.number().int().nonnegative().optional(),
  error: z.string().min(1).max(240).optional(),
});

const StoredJobSchema = z.object({
  id: z.string().uuid(),
  ownerOrganizationId: z.string().uuid(),
  status: z.enum(['queued', 'processing', 'completed', 'failed']),
  total: z.number().int().min(1).max(100),
  createdAt: z.string().datetime(),
  startedAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  cases: z.array(StoredCaseSchema).min(1).max(100),
});

type StoredJob = z.infer<typeof StoredJobSchema>;
type StoredCaseStatus = 'queued' | 'processing' | 'completed' | 'failed' | 'timed_out';

export interface JudgeBulkJobView {
  id: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  total: number;
  queued: number;
  processing: number;
  completed: number;
  failed: number;
  timedOut: number;
  remaining: number;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  cases: Array<{
    caseId: string;
    summary: string;
    request: JudgeBulkCase['request'];
    status: 'queued' | 'processing' | 'completed' | 'failed' | 'timed_out';
    output?: ChallengeEvaluateOutput;
    expected?: JudgeExpectedResult;
    pass?: boolean;
    latencyMs?: number;
    error?: string;
  }>;
}

function jobKey(jobId: string): string {
  return `judge-bulk:job:${jobId}`;
}

function caseSummary(item: JudgeBulkCase): string {
  return `${item.request.category} · ${item.request.actionType} · ${item.request.targetResource}`;
}

function toView(job: StoredJob): JudgeBulkJobView {
  const count = (status: StoredCaseStatus) =>
    job.cases.filter((item) => item.status === status).length;
  return {
    id: job.id,
    status: job.status,
    total: job.total,
    queued: count('queued'),
    processing: count('processing'),
    completed: count('completed'),
    failed: count('failed'),
    timedOut: count('timed_out'),
    remaining: job.cases.filter((item) => item.status === 'queued' || item.status === 'processing').length,
    createdAt: job.createdAt,
    ...(job.startedAt ? { startedAt: job.startedAt } : {}),
    ...(job.completedAt ? { completedAt: job.completedAt } : {}),
    cases: job.cases.map((item) => {
      const parsed = JudgeBulkPayloadSchema.parse({
        cases: [{ request: item.request, ...(item.expected ? { expected: item.expected } : {}) }],
      });
      const request = parsed.cases[0];
      if (!request) throw new Error('Stored judge case is missing.');
      const output = item.output;
      return {
        caseId: request.request.requestId,
        summary: caseSummary(request),
        request: request.request,
        status: item.status,
        ...(output ? { output } : {}),
        ...(item.expected ? { expected: item.expected } : {}),
        ...(output && item.expected?.decision
          ? { pass: output.decision === item.expected.decision }
          : {}),
        ...(item.latencyMs !== undefined ? { latencyMs: item.latencyMs } : {}),
        ...(item.error ? { error: item.error } : {}),
      };
    }),
  };
}

function parseStoredJob(raw: unknown): StoredJob {
  const data: unknown = typeof raw === 'string' ? JSON.parse(raw) : raw;
  return StoredJobSchema.parse(data);
}

export class JudgeBulkQueue {
  constructor(private readonly deps: AppDependencies) {}

  validate(payload: unknown): JudgeBulkPayload {
    return JudgeBulkPayloadSchema.parse(payload);
  }

  async enqueue(payload: unknown, ownerOrganizationId: string): Promise<JudgeBulkJobView> {
    const input = this.validate(payload);
    if (!this.deps.cache) {
      throw new Error('Bulk evaluation requires the configured Redis-compatible cache.');
    }
    const id = randomUUID();
    const lockAcquired = await this.deps.cache.setIfAbsent(ACTIVE_LOCK_KEY, id, LOCK_TTL_SECONDS);
    if (!lockAcquired) {
      throw new Error('A bulk evaluation is already in progress. Wait for it to finish before starting another.');
    }

    const job: StoredJob = {
      id,
      ownerOrganizationId,
      status: 'queued',
      total: input.cases.length,
      createdAt: new Date().toISOString(),
      cases: input.cases.map((item) => ({
        request: item.request,
        ...(item.expected ? { expected: item.expected } : {}),
        status: 'queued',
      })),
    };
    await this.save(job);
    void this.process(id);
    return toView(job);
  }

  async get(jobId: string, ownerOrganizationId: string): Promise<JudgeBulkJobView | null> {
    if (!this.deps.cache) return null;
    const raw = await this.deps.cache.get(jobKey(jobId));
    if (!raw) return null;
    const job = parseStoredJob(raw);
    return job.ownerOrganizationId === ownerOrganizationId ? toView(job) : null;
  }

  private async save(job: StoredJob): Promise<void> {
    if (!this.deps.cache) return;
    await this.deps.cache.set(jobKey(job.id), JSON.stringify(job), JOB_TTL_SECONDS);
  }

  private async load(jobId: string): Promise<StoredJob | null> {
    if (!this.deps.cache) return null;
    const raw = await this.deps.cache.get(jobKey(jobId));
    return raw ? parseStoredJob(raw) : null;
  }

  private async process(jobId: string): Promise<void> {
    try {
      const initial = await this.load(jobId);
      if (!initial) return;
      let job: StoredJob = { ...initial, status: 'processing', startedAt: new Date().toISOString() };
      await this.save(job);

      for (let index = 0; index < job.cases.length; index += 1) {
        const current = job.cases[index];
        if (!current) continue;
        current.status = 'processing';
        await this.save(job);
        const startedAt = Date.now();
        try {
          // Expected metadata is deliberately absent from the evaluator input.
          current.output = evaluateJudgeCase(current.request, this.deps.evaluateDecision);
          current.latencyMs = Date.now() - startedAt;
          current.status = current.latencyMs > CASE_TIMEOUT_MS ? 'timed_out' : 'completed';
          if (current.status === 'timed_out') {
            current.error = 'Evaluation exceeded the 30-second response deadline.';
          }
        } catch (error: unknown) {
          current.status = 'failed';
          current.latencyMs = Date.now() - startedAt;
          current.error = error instanceof Error ? error.message.slice(0, 240) : 'Evaluation failed.';
        }
        await this.save(job);
        if (index < job.cases.length - 1) {
          await new Promise<void>((resolve) => setTimeout(resolve, DISPATCH_INTERVAL_MS));
        }
      }

      job = { ...job, status: 'completed', completedAt: new Date().toISOString() };
      await this.save(job);
    } catch (error: unknown) {
      const job = await this.load(jobId);
      if (job) {
        job.status = 'failed';
        job.completedAt = new Date().toISOString();
        await this.save(job);
      }
      this.deps.logger.error({ errName: error instanceof Error ? error.name : 'Unknown', jobId }, 'Judge bulk queue failed');
    } finally {
      if (this.deps.cache) await this.deps.cache.del(ACTIVE_LOCK_KEY);
    }
  }
}
