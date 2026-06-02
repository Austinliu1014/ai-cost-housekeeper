import type {
  AgentBillingCycle,
  AgentCommercialUseAllowed,
  AgentCostSource,
  AgentDataSensitivityLevel,
  AgentDeploymentType,
  AgentKeepRecommendation,
  AgentModelSource,
  AgentPricingType,
  AgentPurchaseStatus,
  AgentTool,
  AgentToolType,
  AgentUsageFrequency,
  ApiProvider,
  ApiProviderType,
  AppSettings,
  AISubscription,
  Currency,
  ModelAsset,
  ToolUseCase
} from "@/lib/types";
import { monthlyEquivalent, toBaseCurrency } from "@/lib/calculations";

export const agentToolTypes = [
  "agent",
  "coding_agent",
  "automation",
  "low_code",
  "browser_agent",
  "desktop_agent",
  "knowledge_base",
  "office_assistant",
  "data_analysis",
  "content_creation",
  "enterprise_app_builder",
  "custom"
] as const satisfies readonly AgentToolType[];

export const agentToolTypeLabels: Record<AgentToolType, string> = {
  agent: "AI 智能体",
  coding_agent: "AI 编程工具",
  automation: "自动化工具",
  low_code: "低代码/无代码工具",
  browser_agent: "浏览器 Agent",
  desktop_agent: "本地电脑 Agent",
  knowledge_base: "知识库工具",
  office_assistant: "办公助手",
  data_analysis: "数据分析工具",
  content_creation: "内容创作工具",
  enterprise_app_builder: "企业应用搭建工具",
  custom: "自定义工具"
};

export const purchaseStatuses = [
  "purchased",
  "trialing",
  "free",
  "not_purchased",
  "expired",
  "canceled",
  "unknown"
] as const satisfies readonly AgentPurchaseStatus[];

export const purchaseStatusLabels: Record<AgentPurchaseStatus, string> = {
  purchased: "已购买",
  trialing: "试用中",
  free: "免费",
  not_purchased: "未购买",
  expired: "已过期",
  canceled: "已取消",
  unknown: "未知"
};

export const pricingTypes = [
  "free",
  "monthly",
  "yearly",
  "pay_as_you_go",
  "lifetime",
  "usage_based",
  "custom",
  "unknown"
] as const satisfies readonly AgentPricingType[];

export const pricingTypeLabels: Record<AgentPricingType, string> = {
  free: "免费",
  monthly: "月付",
  yearly: "年付",
  pay_as_you_go: "按量付费",
  lifetime: "买断",
  usage_based: "用量计费",
  custom: "自定义",
  unknown: "未知"
};

export const agentBillingCycles = ["none", "monthly", "yearly", "one_time", "usage_based", "custom"] as const satisfies readonly AgentBillingCycle[];

export const agentBillingCycleLabels: Record<AgentBillingCycle, string> = {
  none: "无",
  monthly: "月度",
  yearly: "年度",
  one_time: "一次性",
  usage_based: "按量",
  custom: "自定义"
};

export const modelSources = ["user_owned_model", "tool_builtin_model", "both", "unknown"] as const satisfies readonly AgentModelSource[];

export const modelSourceLabels: Record<AgentModelSource, string> = {
  user_owned_model: "使用我已购买的模型/API",
  tool_builtin_model: "使用工具自带模型/套餐",
  both: "两者都可以",
  unknown: "暂不确定"
};

export const costSources = [
  "user_api_key",
  "tool_subscription",
  "tool_credits",
  "free_quota",
  "mixed",
  "unknown"
] as const satisfies readonly AgentCostSource[];

export const costSourceLabels: Record<AgentCostSource, string> = {
  user_api_key: "用户 API Key 成本",
  tool_subscription: "工具订阅成本",
  tool_credits: "工具自带额度成本",
  free_quota: "免费额度",
  mixed: "混合成本",
  unknown: "未知"
};

export const agentUsageFrequencies = ["high", "medium", "low", "rarely", "unused"] as const satisfies readonly AgentUsageFrequency[];

export const agentUsageFrequencyLabels: Record<AgentUsageFrequency, string> = {
  high: "高频",
  medium: "中频",
  low: "低频",
  rarely: "很少",
  unused: "未使用"
};

export const keepRecommendations = ["keep", "downgrade", "cancel", "observe", "unknown"] as const satisfies readonly AgentKeepRecommendation[];

export const keepRecommendationLabels: Record<AgentKeepRecommendation, string> = {
  keep: "建议保留",
  downgrade: "建议降级",
  cancel: "建议取消",
  observe: "建议观察",
  unknown: "待判断"
};

export const deploymentTypes = ["cloud", "local", "hybrid", "unknown"] as const satisfies readonly AgentDeploymentType[];
export const deploymentTypeLabels: Record<AgentDeploymentType, string> = {
  cloud: "云端",
  local: "本地",
  hybrid: "混合",
  unknown: "未知"
};

export const dataSensitivityLevels = ["low", "medium", "high", "unknown"] as const satisfies readonly AgentDataSensitivityLevel[];
export const dataSensitivityLevelLabels: Record<AgentDataSensitivityLevel, string> = {
  low: "低",
  medium: "中",
  high: "高",
  unknown: "未知"
};

export const commercialUseAllowedValues = ["yes", "no", "unknown"] as const satisfies readonly AgentCommercialUseAllowed[];
export const commercialUseAllowedLabels: Record<AgentCommercialUseAllowed, string> = {
  yes: "可商用",
  no: "不可商用",
  unknown: "未知"
};

export const apiProviderTypes = ["official_api", "aggregator", "local", "custom"] as const satisfies readonly ApiProviderType[];
export const apiProviderTypeLabels: Record<ApiProviderType, string> = {
  official_api: "官方 API",
  aggregator: "聚合平台",
  local: "本地模型",
  custom: "自定义"
};

export const agentToolPresets: Array<{
  name: string;
  vendor: string;
  toolType: AgentToolType;
  officialUrl?: string;
}> = [
  { name: "OpenClaw", vendor: "OpenClaw", toolType: "agent" },
  { name: "WorkBuddy", vendor: "WorkBuddy", toolType: "desktop_agent" },
  { name: "QClaw", vendor: "QClaw", toolType: "agent" },
  { name: "AiPy Pro", vendor: "AiPy", toolType: "desktop_agent" },
  { name: "飞书妙搭", vendor: "飞书", toolType: "enterprise_app_builder" },
  { name: "JVS Claw", vendor: "JVS", toolType: "enterprise_app_builder" },
  { name: "阶跃", vendor: "阶跃星辰", toolType: "agent" },
  { name: "Auto Claw", vendor: "Auto Claw", toolType: "automation" },
  { name: "Molili", vendor: "Molili", toolType: "agent" },
  { name: "当贝", vendor: "当贝", toolType: "office_assistant" },
  { name: "悟空阿里", vendor: "阿里", toolType: "agent" },
  { name: "Hermes", vendor: "Hermes", toolType: "desktop_agent" },
  { name: "Alice", vendor: "Alice", toolType: "desktop_agent" },
  { name: "Claude Code", vendor: "Anthropic", toolType: "coding_agent", officialUrl: "https://claude.ai/code" },
  { name: "Trae", vendor: "字节跳动", toolType: "coding_agent" },
  { name: "Cursor", vendor: "Anysphere", toolType: "coding_agent", officialUrl: "https://cursor.com" },
  { name: "Windsurf", vendor: "Windsurf", toolType: "coding_agent", officialUrl: "https://windsurf.com" },
  { name: "Codex", vendor: "OpenAI", toolType: "coding_agent" },
  { name: "GitHub Copilot", vendor: "GitHub", toolType: "coding_agent", officialUrl: "https://github.com/features/copilot" },
  { name: "Replit", vendor: "Replit", toolType: "coding_agent", officialUrl: "https://replit.com" },
  { name: "Bolt", vendor: "StackBlitz", toolType: "enterprise_app_builder", officialUrl: "https://bolt.new" },
  { name: "v0", vendor: "Vercel", toolType: "enterprise_app_builder", officialUrl: "https://v0.dev" },
  { name: "Coze", vendor: "字节跳动", toolType: "agent" },
  { name: "Dify", vendor: "Dify", toolType: "agent", officialUrl: "https://dify.ai" },
  { name: "FastGPT", vendor: "FastGPT", toolType: "knowledge_base" },
  { name: "n8n", vendor: "n8n", toolType: "automation", officialUrl: "https://n8n.io" },
  { name: "Make", vendor: "Make", toolType: "automation", officialUrl: "https://www.make.com" },
  { name: "Zapier", vendor: "Zapier", toolType: "automation", officialUrl: "https://zapier.com" },
  { name: "Manus", vendor: "Manus", toolType: "browser_agent" },
  { name: "Genspark", vendor: "Genspark", toolType: "agent" },
  { name: "Perplexity", vendor: "Perplexity", toolType: "agent", officialUrl: "https://www.perplexity.ai" },
  { name: "Flowith", vendor: "Flowith", toolType: "agent" },
  { name: "自定义工具", vendor: "", toolType: "custom" }
];

const useCaseGroups: Array<{
  domain: string;
  recommendedToolTypes: AgentToolType[];
  names: string[];
}> = [
  {
    domain: "编程开发",
    recommendedToolTypes: ["coding_agent", "agent", "automation"],
    names: ["代码生成", "代码审查", "Bug 修复", "项目重构", "自动生成测试", "生成接口文档", "自动部署辅助", "数据库设计", "前端页面生成", "后端接口生成"]
  },
  {
    domain: "办公自动化",
    recommendedToolTypes: ["office_assistant", "automation", "low_code"],
    names: ["文档生成", "表格处理", "会议纪要", "邮件回复", "PPT 大纲", "工作计划", "周报月报", "合同初稿", "流程整理"]
  },
  {
    domain: "内容创作",
    recommendedToolTypes: ["content_creation", "agent"],
    names: ["公众号文章", "小红书笔记", "视频脚本", "短视频分镜", "海报文案", "直播脚本", "课程大纲", "私域朋友圈文案"]
  },
  {
    domain: "投融资与企业服务",
    recommendedToolTypes: ["data_analysis", "agent", "office_assistant"],
    names: ["BP 优化", "路演稿", "估值模型", "尽调清单", "行业研究", "竞品分析", "融资计划", "投资亮点提炼", "企业诊断报告", "政策匹配分析"]
  },
  {
    domain: "企业咨询",
    recommendedToolTypes: ["agent", "data_analysis", "office_assistant"],
    names: ["战略规划", "商业模式梳理", "增长诊断", "组织流程优化", "股权激励方案", "产业研究", "资本路径规划", "政企合作方案"]
  },
  {
    domain: "数据分析",
    recommendedToolTypes: ["data_analysis", "agent"],
    names: ["Excel 分析", "财务数据分析", "经营看板", "销售数据分析", "用户行为分析", "数据清洗", "图表生成"]
  },
  {
    domain: "知识管理",
    recommendedToolTypes: ["knowledge_base", "agent"],
    names: ["知识库搭建", "文档归档", "资料总结", "语义检索", "问答机器人", "文件批量分析"]
  },
  {
    domain: "自动化流程",
    recommendedToolTypes: ["automation", "low_code"],
    names: ["n8n 工作流", "飞书自动化", "企业微信自动化", "API 串联", "表单自动处理", "消息通知", "数据同步", "内容自动发布"]
  },
  {
    domain: "浏览器 Agent",
    recommendedToolTypes: ["browser_agent", "agent"],
    names: ["网页信息采集", "网页表单填写", "竞品信息收集", "招聘信息收集", "新闻监控", "网页批量操作"]
  },
  {
    domain: "本地电脑 Agent",
    recommendedToolTypes: ["desktop_agent", "agent"],
    names: ["文件整理", "批量重命名", "本地文档分析", "截图识别", "桌面自动化", "本地数据处理"]
  },
  {
    domain: "企业应用搭建",
    recommendedToolTypes: ["enterprise_app_builder", "low_code"],
    names: ["飞书妙搭应用", "低代码系统", "CRM 小工具", "项目管理工具", "内部审批系统", "数据填报系统"]
  },
  {
    domain: "AI 学习助手",
    recommendedToolTypes: ["agent", "knowledge_base"],
    names: ["学习计划", "错题分析", "考研复习", "知识点总结", "题库练习", "记忆卡片"]
  }
];

export const defaultToolUseCases: ToolUseCase[] = useCaseGroups.flatMap((group) =>
  group.names.map((name) => ({
    id: `use_case_${group.domain}_${name}`.replace(/[^a-zA-Z0-9\u4e00-\u9fa5]+/g, "_"),
    name,
    domain: group.domain,
    description: `${group.domain}中的${name}场景。`,
    examples: [`用 AI 工具完成${name}`, `评估${name}的成本和效率`],
    recommendedToolTypes: group.recommendedToolTypes,
    createdAt: "2026-05-23T00:00:00.000Z",
    updatedAt: "2026-05-23T00:00:00.000Z"
  }))
);

export const apiProviderPresets: Array<{
  id: string;
  name: string;
  providerType: ApiProviderType;
  officialUrl: string;
  models: Array<{
    id: string;
    name: string;
    modelFamily: string;
    supportsCoding?: boolean;
    supportsAgent?: boolean;
    contextLength?: number;
  }>;
}> = [
  {
    id: "openai",
    name: "OpenAI API",
    providerType: "official_api",
    officialUrl: "https://platform.openai.com",
    models: [
      { id: "gpt_4o", name: "GPT-4o", modelFamily: "GPT", supportsAgent: true, supportsCoding: true, contextLength: 128000 },
      { id: "gpt_4_1", name: "GPT-4.1", modelFamily: "GPT", supportsAgent: true, supportsCoding: true, contextLength: 1047576 }
    ]
  },
  {
    id: "claude",
    name: "Claude API",
    providerType: "official_api",
    officialUrl: "https://console.anthropic.com",
    models: [
      { id: "claude_sonnet", name: "Claude Sonnet", modelFamily: "Claude", supportsAgent: true, supportsCoding: true, contextLength: 200000 },
      { id: "claude_opus", name: "Claude Opus", modelFamily: "Claude", supportsAgent: true, supportsCoding: true, contextLength: 200000 }
    ]
  },
  {
    id: "gemini",
    name: "Gemini API",
    providerType: "official_api",
    officialUrl: "https://ai.google.dev",
    models: [{ id: "gemini_pro", name: "Gemini Pro", modelFamily: "Gemini", supportsAgent: true, supportsCoding: true, contextLength: 1000000 }]
  },
  {
    id: "deepseek",
    name: "DeepSeek API",
    providerType: "official_api",
    officialUrl: "https://platform.deepseek.com",
    models: [{ id: "deepseek_coder", name: "DeepSeek Coder", modelFamily: "DeepSeek", supportsAgent: true, supportsCoding: true, contextLength: 128000 }]
  },
  {
    id: "qwen",
    name: "通义千问 API",
    providerType: "official_api",
    officialUrl: "https://bailian.console.aliyun.com",
    models: [{ id: "qwen_max", name: "Qwen Max", modelFamily: "Qwen", supportsAgent: true, supportsCoding: true, contextLength: 128000 }]
  },
  {
    id: "doubao",
    name: "豆包 API",
    providerType: "official_api",
    officialUrl: "https://www.volcengine.com/product/ark",
    models: [{ id: "doubao_pro", name: "Doubao Pro", modelFamily: "Doubao", supportsAgent: true, supportsCoding: true, contextLength: 128000 }]
  },
  {
    id: "openrouter",
    name: "OpenRouter",
    providerType: "aggregator",
    officialUrl: "https://openrouter.ai",
    models: [{ id: "openrouter_multi", name: "OpenRouter Models", modelFamily: "Aggregator", supportsAgent: true, supportsCoding: true, contextLength: 128000 }]
  },
  {
    id: "custom",
    name: "自定义 API",
    providerType: "custom",
    officialUrl: "",
    models: [{ id: "custom_model", name: "自定义模型", modelFamily: "Custom", supportsAgent: true, supportsCoding: true, contextLength: 0 }]
  }
];

export function mergeDefaultUseCases(existing: ToolUseCase[]) {
  const map = new Map(existing.map((item) => [item.id, item]));
  defaultToolUseCases.forEach((item) => {
    if (!map.has(item.id)) map.set(item.id, item);
  });
  return [...map.values()].sort((a, b) => `${a.domain}${a.name}`.localeCompare(`${b.domain}${b.name}`, "zh-CN"));
}

export function monthlyCostForAgentTool(
  tool: AgentTool,
  settings: AppSettings,
  subscriptions: AISubscription[] = []
) {
  const linked = tool.linkedSubscriptionId
    ? subscriptions.find((item) => item.id === tool.linkedSubscriptionId)
    : undefined;
  if (linked) return monthlyEquivalent(linked, settings);
  if (tool.monthlyCostEstimate > 0) return toBaseCurrency(tool.monthlyCostEstimate, tool.currency, settings);
  if (tool.billingCycle === "yearly") return toBaseCurrency(tool.priceAmount, tool.currency, settings) / 12;
  if (tool.billingCycle === "monthly") return toBaseCurrency(tool.priceAmount, tool.currency, settings);
  if (tool.pricingType === "usage_based" || tool.billingCycle === "usage_based") {
    return toBaseCurrency(tool.priceAmount, tool.currency, settings);
  }
  return 0;
}

export function inferAgentRecommendation(tool: AgentTool, monthlyCost: number): AgentKeepRecommendation {
  if (["high", "medium"].includes(tool.usageFrequency) && tool.valueScore >= 8) return "keep";
  if (monthlyCost >= 50 && ["rarely", "unused"].includes(tool.usageFrequency)) return "cancel";
  if (monthlyCost >= 30 && tool.usageFrequency === "low") return "observe";
  if (tool.valueScore <= 4 && monthlyCost > 0) return "downgrade";
  return tool.keepRecommendation === "unknown" ? "observe" : tool.keepRecommendation;
}

export function buildAgentToolInsights(
  tools: AgentTool[],
  settings: AppSettings,
  subscriptions: AISubscription[] = []
) {
  const activeTools = tools.filter((tool) => !tool.deletedAt);
  const costByType = new Map<AgentToolType, number>();
  const costByDomain = new Map<string, number>();
  const costBySource = new Map<AgentCostSource, number>();
  const highFrequency = [...activeTools]
    .sort((a, b) => frequencyWeight(b.usageFrequency) - frequencyWeight(a.usageFrequency))
    .slice(0, 8);
  const lowFrequencyHighCost = activeTools
    .map((tool) => ({ tool, monthlyCost: monthlyCostForAgentTool(tool, settings, subscriptions) }))
    .filter(({ tool, monthlyCost }) => monthlyCost > 0 && ["low", "rarely", "unused"].includes(tool.usageFrequency))
    .sort((a, b) => b.monthlyCost - a.monthlyCost)
    .slice(0, 8);

  let totalMonthlyCost = 0;
  activeTools.forEach((tool) => {
    const monthlyCost = monthlyCostForAgentTool(tool, settings, subscriptions);
    totalMonthlyCost += monthlyCost;
    costByType.set(tool.toolType, (costByType.get(tool.toolType) ?? 0) + monthlyCost);
    costByDomain.set(tool.primaryDomain || "未标注领域", (costByDomain.get(tool.primaryDomain || "未标注领域") ?? 0) + monthlyCost);
    costBySource.set(tool.costSource, (costBySource.get(tool.costSource) ?? 0) + monthlyCost);
  });

  const suggestions = activeTools.flatMap((tool) => {
    const monthlyCost = monthlyCostForAgentTool(tool, settings, subscriptions);
    const messages: string[] = [];
    const recommendation = inferAgentRecommendation(tool, monthlyCost);
    if (recommendation === "cancel") messages.push(`${tool.name} 成本较高且使用很少，建议取消或转入观察。`);
    if (recommendation === "downgrade") messages.push(`${tool.name} 价值评分偏低，可评估降级套餐。`);
    if (recommendation === "keep") messages.push(`${tool.name} 使用频率和价值评分较高，建议重点保留。`);
    if (tool.costSource === "user_api_key" && !tool.selectedModelId) messages.push(`${tool.name} 使用用户 API Key，但尚未绑定模型。`);
    if (tool.costSource === "tool_subscription" && !tool.builtinModelPrice.trim() && tool.priceAmount <= 0) {
      messages.push(`${tool.name} 成本来源为工具订阅，建议补充套餐价格。`);
    }
    if (tool.purchaseStatus === "trialing" && tool.expiryDate) {
      const days = Math.ceil((new Date(`${tool.expiryDate}T23:59:59`).getTime() - Date.now()) / 86_400_000);
      if (days >= 0 && days <= 7) messages.push(`${tool.name} 试用将在 ${days} 天内到期。`);
    }
    return messages;
  });

  return {
    totalMonthlyCost,
    costByType: mapEntries(costByType, agentToolTypeLabels),
    costByDomain: [...costByDomain.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value),
    costBySource: mapEntries(costBySource, costSourceLabels),
    highFrequency,
    lowFrequencyHighCost,
    suggestions: suggestions.slice(0, 10),
    keepCount: activeTools.filter((tool) => inferAgentRecommendation(tool, monthlyCostForAgentTool(tool, settings, subscriptions)) === "keep").length,
    downgradeCount: activeTools.filter((tool) => inferAgentRecommendation(tool, monthlyCostForAgentTool(tool, settings, subscriptions)) === "downgrade").length,
    cancelCount: activeTools.filter((tool) => inferAgentRecommendation(tool, monthlyCostForAgentTool(tool, settings, subscriptions)) === "cancel").length,
    observeCount: activeTools.filter((tool) => inferAgentRecommendation(tool, monthlyCostForAgentTool(tool, settings, subscriptions)) === "observe").length
  };
}

function frequencyWeight(value: AgentUsageFrequency) {
  return { high: 5, medium: 4, low: 3, rarely: 2, unused: 1 }[value] ?? 0;
}

function mapEntries<T extends string>(map: Map<T, number>, labels: Record<T, string>) {
  return [...map.entries()]
    .map(([key, value]) => ({ key, label: labels[key], value }))
    .sort((a, b) => b.value - a.value);
}

export function buildApiProviderSeed(userId: string, now: string) {
  const safe = userId.replace(/[^a-zA-Z0-9_-]/g, "");
  const providers: ApiProvider[] = [];
  const models: ModelAsset[] = [];
  apiProviderPresets.forEach((preset) => {
    const providerId = `api_provider_${safe}_${preset.id}`;
    providers.push({
      id: providerId,
      ownerType: "user",
      ownerId: userId,
      name: preset.name,
      providerType: preset.providerType,
      officialUrl: preset.officialUrl,
      accountIdentifier: "",
      purchaseStatus: "unknown",
      balance: 0,
      currency: "CNY" as Currency,
      billingType: "按量计费",
      notes: "系统预置候选项，可按真实采购情况编辑。",
      createdAt: now,
      updatedAt: now
    });
    preset.models.forEach((model) => {
      models.push({
        id: `model_${safe}_${preset.id}_${model.id}`,
        apiProviderId: providerId,
        name: model.name,
        modelFamily: model.modelFamily,
        inputPrice: 0,
        outputPrice: 0,
        contextLength: model.contextLength ?? 0,
        supportsText: true,
        supportsImage: false,
        supportsAudio: false,
        supportsVideo: false,
        supportsCoding: model.supportsCoding ?? false,
        supportsAgent: model.supportsAgent ?? false,
        notes: "预置模型候选项，价格请按实际采购补充。",
        createdAt: now,
        updatedAt: now
      });
    });
  });
  return { providers, models };
}
