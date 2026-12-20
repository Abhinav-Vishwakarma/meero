import { describe, expect, it } from 'vitest';
import { classifyAssistantIntent } from './intent-router.js';

describe('classifyAssistantIntent (9 intents)', () => {
  it.each([
    ['Please process a full refund of INR 5,000 for transaction TXN-9001.', false, 'DECISION_REQUEST'],
    ['Can I get my money back for TXN-9001?', false, 'DECISION_REQUEST'],
    ['So am I eligible for refund?', true, 'DECISION_REQUEST'],
    ['Tell me about our company policies.', false, 'POLICY_QUERY'],
    ['What is our reimbursement limit?', false, 'POLICY_QUERY'],
    ['Explain the leave policy.', false, 'POLICY_QUERY'],
    ['Who can approve my expenses?', false, 'POLICY_QUERY'],
    ['Summarize the employee handbook.', false, 'DOCUMENT_SUMMARY'],
    ['Show me the source of that policy.', true, 'FOLLOW_UP'],
    ['What changed between two policy versions?', false, 'POLICY_COMPARISON'],
    ['Am I eligible for reimbursement of ₹5,000?', false, 'DECISION_REQUEST'],
    ['What is the status of my request?', false, 'REQUEST_STATUS'],
    ['Hello!', false, 'GENERAL_CONVERSATION'],
  ])('classifies "%s" -> %s', (message, hasPriorHistory, expected) => {
    const res = classifyAssistantIntent({
      message,
      hasAttachments: false,
      hasPriorHistory,
    });
    expect(res.intent).toBe(expected);
  });
});
