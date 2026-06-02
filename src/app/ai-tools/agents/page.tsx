import { Suspense } from "react";
import { AgentToolsClient } from "@/components/agent-tools-client";

export default function AgentToolsPage() {
  return (
    <Suspense fallback={<div className="px-6 py-10 text-sm text-[var(--muted)]">正在加载 AI 工具资产...</div>}>
      <AgentToolsClient />
    </Suspense>
  );
}
