import {
  billingModes,
  currencies,
  paymentMethods,
  platformTypes,
  subscriptionStatuses,
  subscriptionTypes,
  usageFrequencies,
  type AISubscription,
  type SubscriptionInput
} from "@/lib/types";

export const csvHeaders = [
  "平台名称",
  "平台类型",
  "官网链接",
  "账号邮箱或手机号",
  "套餐名称",
  "订阅类型",
  "订阅方式",
  "支付金额",
  "币种",
  "支付方式",
  "购买日期",
  "到期日期",
  "是否自动续费",
  "当前状态",
  "使用频率",
  "备注",
  "取消订阅入口",
  "发票或账单截图",
  "本月 Token 消耗",
  "输入 Token",
  "输出 Token",
  "本月 API 费用",
  "当前余额",
  "额度重置时间",
  "常用模型",
  "使用平台",
  "应用方向",
  "成本价值评分",
  "是否建议保留",
  "余额提醒阈值",
  "部门",
  "成员"
];

function csvEscape(value: unknown) {
  const text = Array.isArray(value) ? value.join("|") : String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function splitCsvLine(line: string) {
  const cells: string[] = [];
  let current = "";
  let quoted = false;

  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];

    if (char === '"' && quoted && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }

  cells.push(current);
  return cells.map((cell) => cell.trim());
}

function pickEnum<T extends readonly string[]>(value: string, options: T, fallback: T[number]) {
  return options.includes(value as T[number]) ? (value as T[number]) : fallback;
}

export function subscriptionsToCsv(items: AISubscription[]) {
  const rows = items.map((item) => [
    item.platformName,
    item.platformType,
    item.website,
    item.accountIdentifier,
    item.planName,
    item.subscriptionType,
    item.billingMode,
    item.amount,
    item.currency,
    item.paymentMethod,
    item.purchaseDate,
    item.expiryDate,
    item.autoRenew ? "是" : "否",
    item.status,
    item.usageFrequency,
    item.notes,
    item.cancelUrl,
    item.invoiceFileName,
    item.monthlyTokens,
    item.inputTokens,
    item.outputTokens,
    item.monthlyApiCost,
    item.currentBalance,
    item.resetDate,
    item.commonModels,
    item.usagePlatforms,
    item.primaryUseCases,
    item.valueScore,
    item.keepRecommendation,
    item.lowBalanceThreshold,
    item.teamDepartment,
    item.ownerMember
  ]);

  return [csvHeaders, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");
}

export function subscriptionTemplateCsv() {
  const sample = [
    "示例平台",
    "通用大模型",
    "https://example.com",
    "account@example.com",
    "Pro",
    "月付",
    "每月自动扣款",
    "20",
    "USD",
    "虚拟卡",
    "2026-05-14",
    "2026-06-14",
    "是",
    "在用",
    "中",
    "这里填写备注",
    "https://example.com/billing",
    "",
    "100000",
    "60000",
    "40000",
    "12.5",
    "50",
    "2026-06-01",
    "GPT-4.1",
    "Codex|Claude Code",
    "写作|AI 编程|智能体",
    "80",
    "建议保留",
    "30",
    "个人",
    "主账号"
  ];

  return [csvHeaders, sample].map((row) => row.map(csvEscape).join(",")).join("\n");
}

export function csvToSubscriptions(csv: string): SubscriptionInput[] {
  const lines = csv
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) return [];
  const headers = splitCsvLine(lines[0]);

  return lines.slice(1).map((line) => {
    const cells = splitCsvLine(line);
    const row = new Map(headers.map((header, index) => [header, cells[index] ?? ""]));
    const purpose = (row.get("应用方向") ?? row.get("主要用途") ?? "")
      .split(/[|,，、]/)
      .map((item) => item.trim())
      .filter(Boolean);

    return {
      platformName: row.get("平台名称") || "未命名平台",
      platformType: pickEnum(row.get("平台类型") ?? "", platformTypes, "自定义"),
      website: row.get("官网链接") ?? "",
      accountIdentifier: row.get("账号邮箱或手机号") ?? "",
      planName: row.get("套餐名称") ?? "",
      subscriptionType: pickEnum(row.get("订阅类型") ?? "", subscriptionTypes, "月付"),
      billingMode: pickEnum(
        row.get("订阅方式") ?? "",
        billingModes,
        ["是", "true", "TRUE", "1"].includes(row.get("是否自动续费") ?? "") ? "每月自动扣款" : "一次性付费"
      ),
      amount: Number(row.get("支付金额") || 0),
      currency: pickEnum(row.get("币种") ?? "", currencies, "CNY"),
      paymentMethod: pickEnum(row.get("支付方式") ?? "", paymentMethods, "其他"),
      purchaseDate: row.get("购买日期") ?? "",
      expiryDate: row.get("到期日期") ?? "",
      autoRenew:
        pickEnum(
          row.get("订阅方式") ?? "",
          billingModes,
          ["是", "true", "TRUE", "1"].includes(row.get("是否自动续费") ?? "") ? "每月自动扣款" : "一次性付费"
        ) !== "一次性付费",
      status: pickEnum(row.get("当前状态") ?? "", subscriptionStatuses, "在用"),
      usageFrequency: pickEnum(row.get("使用频率") ?? "", usageFrequencies, "中"),
      notes: row.get("备注") ?? "",
      cancelUrl: row.get("取消订阅入口") ?? "",
      invoiceFileName: row.get("发票或账单截图") ?? "",
      monthlyTokens: Number(row.get("本月 Token 消耗") || 0),
      inputTokens: Number(row.get("输入 Token") || 0),
      outputTokens: Number(row.get("输出 Token") || 0),
      monthlyApiCost: Number(row.get("本月 API 费用") || 0),
      currentBalance: Number(row.get("当前余额") || 0),
      resetDate: row.get("额度重置时间") ?? "",
      commonModels: row.get("常用模型") ?? "",
      usagePlatforms: (row.get("使用平台") ?? "")
        .split(/[|,，、]/)
        .map((item) => item.trim())
        .filter(Boolean),
      primaryUseCases: purpose,
      valueScore: Number(row.get("成本价值评分") || 70),
      keepRecommendation:
        (row.get("是否建议保留") as SubscriptionInput["keepRecommendation"]) || "建议观察",
      reminderDays: [7, 3, 0],
      lowBalanceThreshold: Number(row.get("余额提醒阈值") || 0),
      teamDepartment: row.get("部门") ?? "个人",
      ownerMember: row.get("成员") ?? "主账号",
      bills: [],
      usageLogs: []
    };
  });
}
