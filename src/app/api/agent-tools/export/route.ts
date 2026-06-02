import { NextResponse } from "next/server";
import {
  agentToolTypeLabels,
  agentUsageFrequencyLabels,
  costSourceLabels,
  modelSourceLabels,
  pricingTypeLabels,
  purchaseStatusLabels
} from "@/lib/agent-tool-catalog";
import { jsonError, requireRequestUser } from "@/lib/server/http";
import { assertFeature, getAgentToolWorkspace } from "@/lib/server/store";

const headers = [
  "工具名称",
  "工具类型",
  "厂商",
  "购买状态",
  "套餐类型",
  "价格",
  "币种",
  "到期时间",
  "模型来源",
  "成本来源",
  "绑定模型",
  "主领域",
  "使用场景",
  "使用频率",
  "价值评分",
  "备注"
];

export async function GET() {
  try {
    const user = await requireRequestUser();
    await assertFeature(user.id, "export");
    const { agentTools, toolUseCases, modelAssets } = await getAgentToolWorkspace(user);
    const useCaseMap = new Map(toolUseCases.map((item) => [item.id, item.name]));
    const modelMap = new Map(modelAssets.map((item) => [item.id, item.name]));
    const rows = agentTools.map((tool) => [
      tool.name,
      agentToolTypeLabels[tool.toolType],
      tool.vendor,
      purchaseStatusLabels[tool.purchaseStatus],
      pricingTypeLabels[tool.pricingType],
      String(tool.priceAmount || tool.monthlyCostEstimate || 0),
      tool.currency,
      tool.expiryDate,
      modelSourceLabels[tool.modelSource],
      costSourceLabels[tool.costSource],
      modelMap.get(tool.selectedModelId) ?? tool.builtinModelName,
      tool.primaryDomain,
      tool.useCaseIds.map((id) => useCaseMap.get(id) ?? id).join(" / "),
      agentUsageFrequencyLabels[tool.usageFrequency],
      String(tool.valueScore),
      tool.notes
    ]);
    const csv = [headers, ...rows].map((row) => row.map(escapeCsv).join(",")).join("\n");
    return new NextResponse(`\uFEFF${csv}`, {
      headers: {
        "content-type": "text/csv; charset=utf-8",
        "content-disposition": "attachment; filename=agent-tools.csv"
      }
    });
  } catch (error) {
    return jsonError(error, error instanceof Error && error.message === "FEATURE_REQUIRES_UPGRADE" ? 402 : 400);
  }
}

function escapeCsv(value: string) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}
