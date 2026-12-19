import { describe, expect, it } from 'vitest';
import { classifyAssistantIntent } from './intent-router.js';

describe('classifyAssistantIntent', () => {
  it('routes policy questions to knowledge_qa (NOT decision_evaluation)', () => {
    const res = classifyAssistantIntent({
      message: 'What is our auto-approve expense limit and receipt requirement?',
      hasAttachments: false,
      hasPriorHistory: false,
    });
    expect(res.intent).toBe('knowledge_qa');
  });

  it('routes explicit reimbursement requests with amount to decision_evaluation', () => {
    const res = classifyAssistantIntent({
      message: 'Please reimburse my $185.00 rail ticket for the client visit.',
      hasAttachments: false,
      hasPriorHistory: false,
    });
    expect(res.intent).toBe('decision_evaluation');
  });

  it('routes greetings to general_conversation', () => {
    const res = classifyAssistantIntent({
      message: 'Hello!',
      hasAttachments: false,
      hasPriorHistory: false,
    });
    expect(res.intent).toBe('general_conversation');
  });

  it('routes short contextual questions to follow_up when history exists', () => {
    const res = classifyAssistantIntent({
      message: 'Does it require a receipt?',
      hasAttachments: false,
      hasPriorHistory: true,
    });
    expect(res.intent).toBe('follow_up');
  });
});
