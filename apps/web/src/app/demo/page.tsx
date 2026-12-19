import React from 'react';
import { ChatWorkbench } from '@/components/chat-workbench';
import { DemoShell } from '@/components/shells';
import { DEMO_SCENARIOS } from '@/lib/demo-scenarios';

export default function DemoWorkspacePage(): React.ReactElement {
  return (
    <DemoShell>
      <ChatWorkbench
        scenarios={DEMO_SCENARIOS}
        welcomeTitle="Isolated Demo Workspace"
        welcomeSubtitle="Explore compliant approvals, missing receipts, equal-authority conflicts, and prompt-injection defenses using fictional data and simulated actions."
      />
    </DemoShell>
  );
}
