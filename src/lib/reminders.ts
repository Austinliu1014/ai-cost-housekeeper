import {
  currentMonthSpend,
  isBalanceWarning,
  isIdle,
  monthlyEquivalent
} from "@/lib/calculations";
import type { AISubscription, AppSettings, CostReminder } from "@/lib/types";
import { daysUntil } from "@/lib/utils";

function levelForExpiry(days: number) {
  if (days <= 0) return "critical" as const;
  if (days <= 3) return "warning" as const;
  return "info" as const;
}

function isAutoBilling(item: AISubscription) {
  return item.billingMode ? item.billingMode !== "一次性付费" : item.autoRenew;
}

export function buildReminders(
  items: AISubscription[],
  settings: AppSettings
): CostReminder[] {
  const reminders: CostReminder[] = [];
  const monthSpend = currentMonthSpend(items, settings);

  if (monthSpend > settings.monthlyBudget) {
    reminders.push({
      id: "budget-overrun",
      kind: "budget",
      level: "critical",
      title: "本月预算已超额",
      message: `当前本月折算支出约 ${Math.round(monthSpend)} CNY，已超过预算 ${settings.monthlyBudget} CNY。`,
      amountImpact: monthSpend - settings.monthlyBudget,
      actionLabel: "复盘高成本项目"
    });
  } else if (monthSpend > settings.monthlyBudget * 0.85) {
    reminders.push({
      id: "budget-near-limit",
      kind: "budget",
      level: "warning",
      title: "本月预算接近上限",
      message: `当前支出已达到预算的 ${Math.round((monthSpend / settings.monthlyBudget) * 100)}%。`,
      amountImpact: settings.monthlyBudget - monthSpend,
      actionLabel: "收紧 API 调用"
    });
  }

  items.forEach((item) => {
    const days = daysUntil(item.expiryDate);
    const trackedDays = item.reminderDays?.length ? item.reminderDays : [7, 3, 0];
    const shouldRemindExpiry =
      Number.isFinite(days) &&
      days >= 0 &&
      (trackedDays.includes(days) || days <= Math.max(...trackedDays));

    if (shouldRemindExpiry) {
      reminders.push({
        id: `expiry-${item.id}`,
        subscriptionId: item.id,
        platformName: item.platformName,
        kind: item.subscriptionType === "试用" ? "trial" : "expiry",
        level: levelForExpiry(days),
        title: days === 0 ? `${item.platformName} 今天到期` : `${item.platformName} ${days} 天后到期`,
        message: `${item.planName || item.subscriptionType} ${isAutoBilling(item) ? "会自动扣款" : "不会自动扣款"}，请提前确认是否保留。`,
        dueDate: item.expiryDate,
        amountImpact: monthlyEquivalent(item, settings),
        actionLabel: isAutoBilling(item) ? "检查扣款" : "确认状态"
      });
    }

    if (item.subscriptionType === "试用" && days >= 0 && days <= 7) {
      reminders.push({
        id: `trial-${item.id}`,
        subscriptionId: item.id,
        platformName: item.platformName,
        kind: "trial",
        level: days <= 1 ? "critical" : "warning",
        title: `${item.platformName} 试用即将结束`,
        message: "试用结束前建议补充使用频率和价值评分，避免自动转付费后遗忘。",
        dueDate: item.expiryDate,
        actionLabel: "评估试用"
      });
    }

    if (isBalanceWarning(item)) {
      reminders.push({
        id: `balance-${item.id}`,
        subscriptionId: item.id,
        platformName: item.platformName,
        kind: "balance",
        level: "warning",
        title: `${item.platformName} 余额低于阈值`,
        message: `当前余额 ${item.currentBalance} ${item.currency}，低于提醒阈值 ${item.lowBalanceThreshold} ${item.currency}。`,
        amountImpact: item.lowBalanceThreshold - item.currentBalance,
        actionLabel: "补充余额或限流"
      });
    }

    if (isIdle(item)) {
      reminders.push({
        id: `idle-${item.id}`,
        subscriptionId: item.id,
        platformName: item.platformName,
        kind: "idle",
        level: monthlyEquivalent(item, settings) > settings.monthlyBudget * 0.05 ? "warning" : "info",
        title: `${item.platformName} 可能闲置`,
        message: `使用频率为 ${item.usageFrequency}，价值评分 ${item.valueScore}/100。`,
        amountImpact: monthlyEquivalent(item, settings),
        actionLabel: "取消或降级"
      });
    }

    if (item.valueScore < 45 && item.status !== "已取消") {
      reminders.push({
        id: `low-value-${item.id}`,
        subscriptionId: item.id,
        platformName: item.platformName,
        kind: "low-value",
        level: "warning",
        title: `${item.platformName} 价值评分偏低`,
        message: "建议和同类工具对比，确认是否保留、降级或迁移到按量付费。",
        amountImpact: monthlyEquivalent(item, settings),
        actionLabel: "做保留决策"
      });
    }
  });

  const weight = { critical: 0, warning: 1, info: 2 };
  return reminders.sort((a, b) => {
    const level = weight[a.level] - weight[b.level];
    if (level !== 0) return level;
    return (b.amountImpact ?? 0) - (a.amountImpact ?? 0);
  });
}
