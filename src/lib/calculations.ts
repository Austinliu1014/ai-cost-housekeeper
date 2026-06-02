import type {
  AISubscription,
  AppSettings,
  Currency,
  DashboardStats,
  MonthlyReport
} from "@/lib/types";
import { daysUntil, monthKey } from "@/lib/utils";

export function toBaseCurrency(amount: number, currency: Currency, settings: AppSettings) {
  return amount * (settings.rates[currency] ?? 1);
}

export function monthlyEquivalent(item: AISubscription, settings: AppSettings) {
  const amount = toBaseCurrency(item.amount || 0, item.currency, settings);

  if (item.subscriptionType === "季度付") return amount / 3;
  if (item.subscriptionType === "半年付") return amount / 6;
  if (item.subscriptionType === "年付") return amount / 12;
  if (item.subscriptionType === "试用") return 0;
  if (item.subscriptionType === "按量付费" || item.subscriptionType === "充值余额") {
    return toBaseCurrency(item.monthlyApiCost || 0, item.currency, settings);
  }

  return amount;
}

const recurringTypes = ["月付", "季度付", "半年付", "年付", "企业账号"];

function isAutoBilling(item: AISubscription) {
  return item.billingMode ? item.billingMode !== "一次性付费" : item.autoRenew;
}

export function apiCostInBase(item: AISubscription, settings: AppSettings) {
  return toBaseCurrency(item.monthlyApiCost || 0, item.currency, settings);
}

export function annualCostForItem(item: AISubscription, settings: AppSettings) {
  return monthlyEquivalent(item, settings) * 12;
}

function parseDate(value: string) {
  const time = value ? new Date(`${value}T00:00:00`).getTime() : NaN;
  return Number.isFinite(time) ? new Date(time) : null;
}

function activeMonthCount(item: AISubscription) {
  const start = parseDate(item.purchaseDate);
  if (!start) return 1;

  const now = new Date();
  const expiry = parseDate(item.expiryDate);
  const end =
    expiry && ["已取消", "暂停"].includes(item.status) && expiry.getTime() < now.getTime()
      ? expiry
      : now;

  if (end.getTime() < start.getTime()) return 0;
  return (end.getFullYear() - start.getFullYear()) * 12 + (end.getMonth() - start.getMonth()) + 1;
}

export function totalCostForItem(item: AISubscription, settings: AppSettings) {
  const billSpend = item.bills.reduce(
    (sum, bill) => sum + toBaseCurrency(bill.amount, bill.currency, settings),
    0
  );

  if (billSpend > 0) return billSpend;

  if (recurringTypes.includes(item.subscriptionType)) {
    return monthlyEquivalent(item, settings) * activeMonthCount(item);
  }

  const paidAmount = toBaseCurrency(item.amount || 0, item.currency, settings);
  const usageSpend = item.usageLogs.reduce(
    (sum, log) => sum + toBaseCurrency(log.apiCost || 0, item.currency, settings),
    0
  );

  return Math.max(paidAmount, usageSpend, monthlyEquivalent(item, settings));
}

export function isUpcoming(item: AISubscription, range = 14) {
  const days = daysUntil(item.expiryDate);
  return days >= 0 && days <= range;
}

export function isIdle(item: AISubscription) {
  return (
    item.status === "闲置" ||
    item.usageFrequency === "几乎不用" ||
    (item.usageFrequency === "低" && item.valueScore < 55)
  );
}

export function isBalanceWarning(item: AISubscription) {
  return (
    item.lowBalanceThreshold > 0 &&
    item.currentBalance >= 0 &&
    item.currentBalance < item.lowBalanceThreshold
  );
}

export function currentMonthSpend(items: AISubscription[], settings: AppSettings) {
  const current = monthKey();

  return items.reduce((sum, item) => {
    const billSpend = item.bills
      .filter((bill) => bill.date.startsWith(current))
      .reduce((billSum, bill) => billSum + toBaseCurrency(bill.amount, bill.currency, settings), 0);

    const recurring =
      ["月付", "季度付", "半年付", "年付"].includes(item.subscriptionType) &&
      item.status !== "已取消" &&
      item.status !== "暂停"
        ? monthlyEquivalent(item, settings)
        : 0;

    return sum + billSpend + recurring + apiCostInBase(item, settings);
  }, 0);
}

export function currentYearSpend(items: AISubscription[], settings: AppSettings) {
  return items.reduce((sum, item) => sum + annualCostForItem(item, settings), 0);
}

export function totalKnownSpend(items: AISubscription[], settings: AppSettings) {
  return items.reduce((sum, item) => sum + totalCostForItem(item, settings), 0);
}

export function nextMonthProjected(items: AISubscription[], settings: AppSettings) {
  return items.reduce((sum, item) => {
    if (item.status === "已取消" || item.status === "暂停") return sum;
    if (item.billingMode === "每月自动扣款" || (!item.billingMode && item.subscriptionType === "月付" && item.autoRenew)) {
      return sum + toBaseCurrency(item.amount, item.currency, settings);
    }
    if (item.billingMode === "每年自动扣款" && isUpcoming(item, 45)) {
      return sum + toBaseCurrency(item.amount, item.currency, settings);
    }
    if (!item.billingMode && item.subscriptionType === "年付" && item.autoRenew && isUpcoming(item, 45)) {
      return sum + toBaseCurrency(item.amount, item.currency, settings);
    }
    return sum + apiCostInBase(item, settings);
  }, 0);
}

export function dashboardStats(items: AISubscription[], settings: AppSettings): DashboardStats {
  const apiCost = items.reduce((sum, item) => sum + apiCostInBase(item, settings), 0);
  const monthSpend = currentMonthSpend(items, settings);

  return {
    monthSpend,
    yearSpend: currentYearSpend(items, settings),
    totalSpend: totalKnownSpend(items, settings),
    nextMonthProjected: nextMonthProjected(items, settings),
    upcomingCount: items.filter((item) => isUpcoming(item)).length,
    idleCount: items.filter(isIdle).length,
    balanceWarningCount: items.filter(isBalanceWarning).length,
    apiCost,
    membershipCost: Math.max(monthSpend - apiCost, 0)
  };
}

export function expenseByType(items: AISubscription[], settings: AppSettings) {
  const map = new Map<string, number>();
  items.forEach((item) => {
    map.set(item.platformType, (map.get(item.platformType) ?? 0) + monthlyEquivalent(item, settings));
  });
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

export function expenseByCurrency(items: AISubscription[], settings: AppSettings) {
  return items.reduce<Record<string, number>>((acc, item) => {
    acc[item.currency] = (acc[item.currency] ?? 0) + monthlyEquivalent(item, settings);
    return acc;
  }, {});
}

export function platformRanking(items: AISubscription[], settings: AppSettings) {
  return [...items]
    .map((item) => ({
      ...item,
      monthlyCostBase: monthlyEquivalent(item, settings),
      annualCostBase: annualCostForItem(item, settings),
      totalCostBase: totalCostForItem(item, settings)
    }))
    .sort((a, b) => b.monthlyCostBase - a.monthlyCostBase);
}

function splitCostAcrossLabels(
  items: AISubscription[],
  settings: AppSettings,
  pickLabels: (item: AISubscription) => string[],
  fallback: string
) {
  const map = new Map<string, { monthlyCost: number; annualCost: number; platformIds: Set<string> }>();

  items.forEach((item) => {
    const labels = pickLabels(item).map((label) => label.trim()).filter(Boolean);
    const scopedLabels = labels.length ? labels : [fallback];
    const monthlyShare = monthlyEquivalent(item, settings) / scopedLabels.length;
    const annualShare = annualCostForItem(item, settings) / scopedLabels.length;

    scopedLabels.forEach((label) => {
      const current = map.get(label) ?? { monthlyCost: 0, annualCost: 0, platformIds: new Set<string>() };
      current.monthlyCost += monthlyShare;
      current.annualCost += annualShare;
      current.platformIds.add(item.id);
      map.set(label, current);
    });
  });

  return [...map.entries()]
    .map(([label, value]) => ({
      label,
      monthlyCost: value.monthlyCost,
      annualCost: value.annualCost,
      platformCount: value.platformIds.size
    }))
    .sort((a, b) => b.monthlyCost - a.monthlyCost);
}

export function applicationDirectionBreakdown(items: AISubscription[], settings: AppSettings) {
  return splitCostAcrossLabels(
    items,
    settings,
    (item) => item.primaryUseCases ?? [],
    "未标注应用方向"
  );
}

export function usagePlatformBreakdown(items: AISubscription[], settings: AppSettings) {
  return splitCostAcrossLabels(
    items,
    settings,
    (item) => item.usagePlatforms ?? [],
    "未标注应用工具"
  );
}

export function lowUsageHighCost(items: AISubscription[], settings: AppSettings) {
  return platformRanking(items, settings).filter(
    (item) => item.monthlyCostBase > settings.monthlyBudget * 0.04 && ["低", "几乎不用"].includes(item.usageFrequency)
  );
}

export function buildMonthlyReport(
  items: AISubscription[],
  settings: AppSettings,
  month = monthKey()
): MonthlyReport {
  const totalSpend = currentMonthSpend(items, settings);
  const apiSpend = items.reduce((sum, item) => sum + apiCostInBase(item, settings), 0);
  const idleItems = items.filter(isIdle);
  const idleWaste = idleItems.reduce((sum, item) => sum + monthlyEquivalent(item, settings), 0);
  const renewalRisk = items
    .filter((item) => isUpcoming(item, 30) && isAutoBilling(item))
    .reduce((sum, item) => sum + monthlyEquivalent(item, settings), 0);
  const expensiveLowUse = lowUsageHighCost(items, settings);
  const top = platformRanking(items, settings)[0];

  const recommendations = [
    top ? `${top.platformName} 是当前成本最高平台，建议复盘是否仍承担核心工作流。` : "暂无平台数据，先录入订阅后再生成建议。",
    idleItems.length
      ? `${idleItems.map((item) => item.platformName).join("、")} 属于闲置或低频工具，可优先取消、暂停或改为按需购买。`
      : "当前没有明显闲置订阅，整体利用率较健康。",
    expensiveLowUse.length
      ? `${expensiveLowUse.map((item) => item.platformName).join("、")} 同时满足低频和高成本，建议本月内做保留决策。`
      : "低频高成本风险不突出。",
    apiSpend > totalSpend * 0.45
      ? "API 费用占比较高，建议对自动化任务设置月度调用上限和模型分层。"
      : "会员费用仍是主要支出，优化重点应放在续费与闲置订阅。"
  ];

  const budgetAdvice =
    totalSpend > settings.monthlyBudget
      ? `本月已超过预算，建议下月预算保持 ${Math.round(totalSpend * 0.9)} CNY 并取消至少一项闲置订阅。`
      : `本月低于预算，建议下月预算设为 ${Math.round(Math.max(totalSpend * 1.1, 300))} CNY，并保留 15% API 弹性额度。`;

  return {
    month,
    totalSpend,
    apiSpend,
    membershipSpend: Math.max(totalSpend - apiSpend, 0),
    idleWaste,
    renewalRisk,
    recommendations,
    budgetAdvice
  };
}
