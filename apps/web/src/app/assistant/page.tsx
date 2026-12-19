import React from 'react';
import { ChatWorkbench } from '@/components/chat-workbench';
import { ConversationalShell } from '@/components/shells';
import { DEMO_SCENARIOS } from '@/lib/demo-scenarios';

export default function AssistantPage(): React.ReactElement {
  return (
    <ConversationalShell title="Employee Assistant">
      <ChatWorkbench scenarios={DEMO_SCENARIOS} />
    </ConversationalShell>
  );
}
