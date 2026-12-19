import { describe, expect, it } from 'vitest';
import { RunEventHub } from './event-hub.js';

const RUN_ID = '11111111-1111-4111-8111-111111111111';
const ORG_ID = '22222222-2222-4222-8222-222222222222';

describe('RunEventHub', () => {
  it('assigns monotonic sequence numbers and replays after Last-Event-ID', async () => {
    const hub = new RunEventHub();
    await hub.registerRun(RUN_ID, ORG_ID);

    const e1 = await hub.publish({
      runId: RUN_ID,
      eventType: 'run.started',
      status: 'in_progress',
      message: 'Started run.',
    });
    const e2 = await hub.publish({
      runId: RUN_ID,
      eventType: 'rule.evaluating',
      status: 'in_progress',
      message: 'Evaluating policy rules.',
    });

    expect(e1.sequenceNo).toBe(1);
    expect(e2.sequenceNo).toBe(2);

    const replayed = await hub.listAfter(RUN_ID, 1);
    expect(replayed).toHaveLength(1);
    expect(replayed[0]?.eventType).toBe('rule.evaluating');
  });

  it('notifies subscribers and cleans up on unsubscribe', async () => {
    const hub = new RunEventHub();
    await hub.registerRun(RUN_ID, ORG_ID);

    const received: string[] = [];
    const unsubscribe = hub.subscribe(RUN_ID, (ev) => received.push(ev.eventType));

    await hub.publish({
      runId: RUN_ID,
      eventType: 'run.started',
      status: 'in_progress',
      message: 'Started.',
    });
    unsubscribe();
    await hub.publish({
      runId: RUN_ID,
      eventType: 'decision.completed',
      status: 'completed',
      message: 'Done.',
    });

    expect(received).toEqual(['run.started']);
  });

  it('aborts controller and emits run.cancelled on cancelRun', async () => {
    const hub = new RunEventHub();
    const controller = await hub.registerRun(RUN_ID, ORG_ID);
    const cancelled = await hub.cancelRun(RUN_ID, 'Cancelled in test.');

    expect(cancelled).toBe(true);
    expect(controller.signal.aborted).toBe(true);
    const events = await hub.listAfter(RUN_ID, 0);
    expect(events[0]?.eventType).toBe('run.cancelled');
  });
});
