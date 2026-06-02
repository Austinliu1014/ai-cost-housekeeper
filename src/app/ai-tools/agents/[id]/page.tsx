import { AgentToolDetailClient } from "@/components/agent-tools-client";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function AgentToolDetailPage({ params }: PageProps) {
  const { id } = await params;
  return <AgentToolDetailClient id={id} />;
}
