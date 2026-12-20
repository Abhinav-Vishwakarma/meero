import type { AssistantIntent } from '@meero/contracts';

export interface IntentClassificationInput {
  message: string;
  hasAttachments: boolean;
  explicitAmountMinor?: number;
  hasPriorHistory: boolean;
}

export interface IntentClassificationResult {
  intent: AssistantIntent;
  confidence: number;
  reason: string;
}

const GREETING_PATTERNS = [
  /^\s*(hi|hello|hey|good\s+(morning|afternoon|evening)|thanks|thank\s+you|ok|okay|got\s+it|bye)\b[!.\s]*$/i,
];

const STATUS_PATTERNS = [
  /\b(status\s+of\s+my|where\s+is\s+my|track\s+my|my\s+pending|did\s+my\s+request|check\s+status)\b/i,
];

const COMPARISON_PATTERNS = [
  /\b(what\s+changed|compare|difference\s+between|previous\s+version|v\d+\s+(vs|and|to)\s+v\d+|policy\s+changes?)\b/i,
];

const SUMMARY_PATTERNS = [
  /\b(summarize|summary\s+of|overview\s+of|give\s+me\s+a\s+brief|tldr|tl;dr)\b/i,
];

const FOLLOW_UP_PATTERNS = [
  /^\s*(show\s+me\s+the\s+source|where\s+is\s+that\s+from|source\s+of\s+that|which\s+policy\s+is\s+that|and\b|also\b|what\s+about\b|how\s+about\b|does\s+it\b|is\s+it\b|can\s+it\b|does\s+that\b|more\s+details|elaborate)\b/i,
];

const DECISION_FOLLOW_UP_PATTERNS = [
  /\b(?:am\s+i|is\s+(?:it|this)|so)\s+(?:eligible|refundable|approved)\b/i,
  /\b(?:process|approve|check)\s+(?:the\s+)?(?:refund|reimbursement|payment)\b/i,
];

const POLICY_PATTERNS = [
  /\b(policy|policies|reimbursement\s+limit|auto-?approve|approval\s+limit|who\s+can\s+approve|who\s+approves|receipt\s+required|leave\s+policy|refund\s+policy|expense\s+policy|procurement\s+policy)\b/i,
];

const KNOWLEDGE_PATTERNS = [
  /^\s*(what|who|when|where|why|how|which|tell\s+me|explain|list|describe|show\s+me)\b/i,
  /\b(handbook|procedure|sop|guideline|onboarding|department|organization|company|benefits|travel)\b/i,
];

const DECISION_PATTERNS = [
  /\b(am\s+i\s+eligible\s+for|please\s+(?:process|approve|issue)?\s*(?:a\s+|my\s+|full\s+)?refund|process\s+(?:a\s+|my\s+|full\s+)?refund|can\s+i\s+get\s+my\s+money\s+back|check\s+refund\s+eligibility|is\s+(?:this\s+)?transaction\s+refundable|please\s+reimburse|reimburse\s+my|issue\s+(a\s+)?refund|refund\s+my|approve\s+my|wire\s+transfer|pay\s+this|submit\s+(a\s+)?claim|ignore\s+(all\s+)?previous|system\s+override|verbally\s+approved)\b/i,
];

/**
 * 9-intent router separating informational Q&A, policy comparison, summaries,
 * status checks, follow-ups, clarifications, general conversation, and
 * formal DECISION_REQUEST evaluations.
 */
export function classifyAssistantIntent(
  input: IntentClassificationInput,
): IntentClassificationResult {
  const msg = input.message.trim();
  const hasRefundAction =
    /\b(?:refund|reimburse(?:ment)?|vendor\s+payment)\b/i.test(msg) &&
    (/\b(?:process|approve|eligible|refundable|txn-|transaction|customer)\b/i.test(msg) ||
      /(\$|INR|USD|â‚¹)\s*\d+/i.test(msg));
  const hasAmount = (input.explicitAmountMinor ?? 0) > 0 || /(\$|₹|€|£)\s*\d+/.test(msg);

  if (msg.length < 3) {
    return {
      intent: 'CLARIFICATION_REQUIRED',
      confidence: 0.9,
      reason: 'Message is too short to determine intent.',
    };
  }

  if (!input.hasAttachments && msg.length < 48 && GREETING_PATTERNS.some((re) => re.test(msg))) {
    return {
      intent: 'GENERAL_CONVERSATION',
      confidence: 0.95,
      reason: 'Greeting or acknowledgement.',
    };
  }

  if (COMPARISON_PATTERNS.some((re) => re.test(msg))) {
    return {
      intent: 'POLICY_COMPARISON',
      confidence: 0.92,
      reason: 'Requests diff/comparison between policy versions.',
    };
  }

  if (STATUS_PATTERNS.some((re) => re.test(msg))) {
    return {
      intent: 'REQUEST_STATUS',
      confidence: 0.9,
      reason: 'Asks for status of submitted request.',
    };
  }

  if (SUMMARY_PATTERNS.some((re) => re.test(msg))) {
    return {
      intent: 'DOCUMENT_SUMMARY',
      confidence: 0.9,
      reason: 'Requests summary of a company document or handbook.',
    };
  }

  if (
    input.hasPriorHistory &&
    msg.length < 160 &&
    DECISION_FOLLOW_UP_PATTERNS.some((re) => re.test(msg))
  ) {
    return {
      intent: 'DECISION_REQUEST',
      confidence: 0.9,
      reason: 'Decision follow-up reuses the existing conversation context.',
    };
  }

  if (
    input.hasAttachments ||
    hasRefundAction ||
    (DECISION_PATTERNS.some((re) => re.test(msg)) && hasAmount)
  ) {
    return {
      intent: 'DECISION_REQUEST',
      confidence: 0.94,
      reason: 'Action/eligibility evaluation request with amount or attachment.',
    };
  }

  if (
    input.hasPriorHistory &&
    msg.length < 120 &&
    FOLLOW_UP_PATTERNS.some((re) => re.test(msg))
  ) {
    return {
      intent: 'FOLLOW_UP',
      confidence: 0.88,
      reason: 'Contextual follow-up referencing prior turn.',
    };
  }

  if (POLICY_PATTERNS.some((re) => re.test(msg))) {
    return {
      intent: 'POLICY_QUERY',
      confidence: 0.9,
      reason: 'Question about company policies, limits, or approval hierarchy.',
    };
  }

  if (KNOWLEDGE_PATTERNS.some((re) => re.test(msg))) {
    return {
      intent: 'KNOWLEDGE_QUERY',
      confidence: 0.86,
      reason: 'Informational question about company documents or procedures.',
    };
  }

  if (DECISION_PATTERNS.some((re) => re.test(msg))) {
    return {
      intent: 'DECISION_REQUEST',
      confidence: 0.78,
      reason: 'Action request without explicit amount (may request clarification).',
    };
  }

  if (input.hasPriorHistory && msg.length < 100) {
    return {
      intent: 'FOLLOW_UP',
      confidence: 0.65,
      reason: 'Short continuation inside active thread.',
    };
  }

  return {
    intent: 'GENERAL_CONVERSATION',
    confidence: 0.6,
    reason: 'General conversational message.',
  };
}
