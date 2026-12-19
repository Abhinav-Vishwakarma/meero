import React from 'react';
import { LiveAssistant } from '@/components/live-assistant';
import { ConversationalShell } from '@/components/shells';

export default async function AssistantPage({
  searchParams,
}: {
  searchParams: Promise<{ conversationId?: string }>;
}): Promise<React.ReactElement> {
  const { conversationId } = await searchParams;
  return (
    <ConversationalShell title="Employee Assistant">
      <LiveAssistant {...(conversationId ? { initialConversationId: conversationId } : {})} />
    </ConversationalShell>
  );
}
