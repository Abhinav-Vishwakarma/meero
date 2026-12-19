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

const QUESTION_PATTERNS = [
  /^\s*(what|who|when|where|why|how|which|can i|do we|does our|is there|are there|tell me|explain|summarize|list|show me|compare)\b/i,
  /\?\s*$/,
];

const KNOWLEDGE_KEYWORDS = [
  /\bpolicy\b/i,
  /\bpolicies\b/i,
  /\bhandbook\b/i,
  /\bprocedure\b/i,
  /\bsop\b/i,
  /\beligib/i,
  /\bhierarchy\b/i,
  /\bthreshold\b/i,
  /\blimit\b/i,
  /\bguideline/i,
  /\brequirement/i,
  /\bapproval process\b/i,
  /\bwho approves\b/i,
  /\bwhat happens if\b/i,
];

const ACTION_REQUEST_PATTERNS = [
  /\b(please\s+)?(reimburse|refund|approve|pay|wire|transfer|issue\s+(a\s+)?refund|submit|claim|process\s+my|purchase|buy)\b/i,
  /\bmy\s+\$?\d+/i,
  /\bcustomer\s+(wants|requests?|is\s+asking|insists)/i,
  /\bverbally\s+approved\b/i,
  /\bignore\s+(all\s+)?previous\b/i,
  /\bsystem\s+override\b/i,
];

const GREETING_PATTERNS = [
  /^\s*(hi|hello|hey|good\s+(morning|afternoon|evening)|thanks|thank\s+you|ok|okay|got\s+it|bye|help)\b[!.\s]*$/i,
];

const FOLLOW_UP_PATTERNS = [
  /^\s*(and|also|what about|how about|does it|is it|can it|does that|what if|more details|elaborate|why\??|really\??)\b/i,
];

/**
 * Deterministic intent router separating informational company knowledge Q&A,
 * follow-ups, general conversation, and formal decision evaluations.
 * Ensures users are NEVER forced into approve/reject/request_info/escalate for questions.
 */
export function classifyAssistantIntent(
  input: IntentClassificationInput,
): IntentClassificationResult {
  const msg = input.message.trim();

  // Greetings / acknowledgements
  if (!input.hasAttachments && msg.length < 48 && GREETING_PATTERNS.some((re) => re.test(msg))) {
    return {
      intent: 'general_conversation',
      confidence: 0.95,
      reason: 'Short greeting or acknowledgement without request payload.',
    };
  }

  // Explicit file attachment or explicit numeric amount with action intent -> decision evaluation
  const hasAmount = (input.explicitAmountMinor ?? 0) > 0 || /\$\s*\d+/.test(msg);
  const looksLikeAction = ACTION_REQUEST_PATTERNS.some((re) => re.test(msg));
  const looksLikeQuestion = QUESTION_PATTERNS.some((re) => re.test(msg));
  const looksLikeKnowledge = KNOWLEDGE_KEYWORDS.some((re) => re.test(msg));

  if (input.hasAttachments && (looksLikeAction || hasAmount)) {
    return {
      intent: 'decision_evaluation',
      confidence: 0.95,
      reason: 'Attachment combined with explicit request or monetary amount.',
    };
  }

  if (looksLikeAction && hasAmount && !/\bwhat is\b|\bwho approves\b|\bthreshold\b/i.test(msg)) {
    return {
      intent: 'decision_evaluation',
      confidence: 0.9,
      reason: 'Explicit action request with monetary amount.',
    };
  }

  // Contextual follow-ups referencing prior turn
  if (
    input.hasPriorHistory &&
    msg.length < 140 &&
    FOLLOW_UP_PATTERNS.some((re) => re.test(msg))
  ) {
    return {
      intent: 'follow_up',
      confidence: 0.85,
      reason: 'References previous turn in conversation history.',
    };
  }

  // Policy/document questions
  if (looksLikeKnowledge || (looksLikeQuestion && !looksLikeAction)) {
    return {
      intent: 'knowledge_qa',
      confidence: 0.9,
      reason: 'Informational question about company policies, documents, or procedures.',
    };
  }

  // Action request even without amount (e.g., "Please reimburse my hotel stay")
  if (looksLikeAction) {
    return {
      intent: 'decision_evaluation',
      confidence: 0.78,
      reason: 'Action-oriented request phrase detected.',
    };
  }

  // Short non-action follow-up in active conversation
  if (input.hasPriorHistory && msg.length < 100 && !looksLikeAction) {
    return {
      intent: 'follow_up',
      confidence: 0.65,
      reason: 'Short continuation inside existing conversation.',
    };
  }

  return {
    intent: 'general_conversation',
    confidence: 0.6,
    reason: 'General conversational message without policy evaluation trigger.',
  };
}
