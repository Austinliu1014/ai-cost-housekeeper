import { NextResponse } from "next/server";
import {
  agentBillingCycleLabels,
  agentToolPresets,
  agentToolTypeLabels,
  agentToolTypes,
  agentUsageFrequencyLabels,
  agentUsageFrequencies,
  apiProviderTypeLabels,
  apiProviderTypes,
  commercialUseAllowedLabels,
  commercialUseAllowedValues,
  costSourceLabels,
  costSources,
  dataSensitivityLevelLabels,
  dataSensitivityLevels,
  deploymentTypeLabels,
  deploymentTypes,
  keepRecommendationLabels,
  keepRecommendations,
  modelSourceLabels,
  modelSources,
  pricingTypeLabels,
  pricingTypes,
  purchaseStatusLabels,
  purchaseStatuses
} from "@/lib/agent-tool-catalog";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { createAgentTool, getAgentToolWorkspace } from "@/lib/server/store";

export async function GET() {
  try {
    const user = await requireRequestUser();
    const workspace = await getAgentToolWorkspace(user);
    return NextResponse.json({
      ...workspace,
      catalog: {
        agentToolTypes,
        agentToolTypeLabels,
        purchaseStatuses,
        purchaseStatusLabels,
        pricingTypes,
        pricingTypeLabels,
        agentBillingCycleLabels,
        modelSources,
        modelSourceLabels,
        costSources,
        costSourceLabels,
        agentUsageFrequencies,
        agentUsageFrequencyLabels,
        keepRecommendations,
        keepRecommendationLabels,
        deploymentTypes,
        deploymentTypeLabels,
        dataSensitivityLevels,
        dataSensitivityLevelLabels,
        commercialUseAllowedValues,
        commercialUseAllowedLabels,
        apiProviderTypes,
        apiProviderTypeLabels,
        agentToolPresets
      }
    });
  } catch (error) {
    return jsonError(error, 401);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRequestUser();
    const agentTool = await createAgentTool(user, await request.json());
    return NextResponse.json({ agentTool }, { status: 201 });
  } catch (error) {
    return jsonError(error, error instanceof Error && error.message === "FREE_TOOL_LIMIT_REACHED" ? 402 : 400);
  }
}
