import React, { Suspense } from 'react';
import { ChatFirstAssistant } from '@/components/chat-first-assistant';

export const dynamic = 'force-dynamic';

export default function AssistantPage(): React.ReactElement {
  return (
    <Suspense fallback={<div className="h-screen w-full meero-chat-atmosphere" />}>
      <ChatFirstAssistant />
    </Suspense>
  );
}
