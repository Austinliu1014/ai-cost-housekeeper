"use client";

import { useEffect, useMemo, useState } from "react";
import { EnterpriseLeadForm } from "@/components/enterprise-lead-form";
import { PricingUpgradeButton } from "@/components/pricing-upgrade-button";
import type { Order, PaymentTransaction, Plan, UserSubscription } from "@/lib/types";

type BillingData = {
  account: { deployMode: "local" | "saas"; plan: Plan; userSubscription: UserSubscription };
  orders: Array<Order & { plan?: Plan }>;
  transactions: PaymentTransaction[];
};

const planCopy: Record<string, string> = {
  free: "适合轻度体验，最多管理 5 个 AI 工具",
  pro_monthly: "适合 AI 重度个人用户，管理无限工具、到期提醒、成本报告",
  pro_yearly: "适合 AI 重度个人用户，管理无限工具、到期提醒、成本报告",
  team_monthly: "适合工作室和小团队，支持成员、部门预算、团队报告",
  team_yearly: "适合工作室和小团队，支持成员、部门预算、团队报告",
  enterprise: "适合企业 AI 工具采购、预算治理、私有化部署和咨询服务"
};

function price(plan: Plan) {
  if (plan.price === "custom") return "联系销售";
  if (plan.price === 0) return "免费";
  return `¥${plan.price}${plan.billingCycle === "monthly" ? " / 月" : plan.billingCycle === "yearly" ? " / 年" : ""}`;
}

function dateText(value?: string) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("zh-CN");
}

export function MembershipCenter() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [billing, setBilling] = useState<BillingData | null>(null);
  const [error, setError] = useState("");
  const isLocalMode = billing?.account.deployMode === "local";
  const featuredPlans = useMemo(() => plans.filter((plan) => plan.code !== "enterprise"), [plans]);
  const enterprisePlan = plans.find((plan) => plan.code === "enterprise");

  async function load() {
    const [plansResponse, billingResponse] = await Promise.all([
      fetch("/api/plans"),
      fetch("/api/billing")
    ]);
    const plansJson = await plansResponse.json();
    const billingJson = await billingResponse.json();
    if (!plansResponse.ok) throw new Error(plansJson.error ?? "读取套餐失败。");
    if (!billingResponse.ok) throw new Error(billingJson.error ?? "读取账单失败。");
    setPlans(plansJson.plans ?? []);
    setBilling(billingJson);
  }

  useEffect(() => {
    load().catch((err) => setError(err instanceof Error ? err.message : "读取会员信息失败。"));
  }, []);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <div className="text-sm font-semibold text-signal-blue">Membership</div>
            <h2 className="mt-2 text-2xl font-semibold">价格、升级、账单与团队版</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-[var(--muted)]">
              套餐选择、会员续费、兑换码和团队版能力统一放在这里，订单金额以后端套餐为准。
            </p>
          </div>
          {billing && (
            <div className="grid min-w-80 gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
              <Info label="当前套餐" value={billing.account.plan.name} />
              <Info label="会员状态" value={billing.account.userSubscription.status} />
              <Info label="到期时间" value={dateText(billing.account.userSubscription.currentPeriodEnd)} />
            </div>
          )}
        </div>
        {error && <div className="mt-4 rounded-xl bg-signal-rose/10 px-4 py-3 text-sm text-signal-rose">{error}</div>}
      </section>

      {isLocalMode ? (
        <section className="rounded-2xl border border-signal-emerald/25 bg-signal-emerald/10 p-5 shadow-soft">
          <div className="text-sm font-semibold text-signal-emerald">Local Mode</div>
          <h3 className="mt-2 text-xl font-semibold">本地模式已启用，无需付费或创建订单</h3>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            当前使用 `DEPLOY_MODE=local`，系统会自动使用本地默认用户，不显示价格购买入口，也不会启用订单、支付和会员限制。切换为 `DEPLOY_MODE=saas` 后，这里会显示套餐、兑换码、账单和团队版升级流程。
          </p>
        </section>
      ) : (
        <RedeemCodeCard onRedeemed={load} />
      )}

      {!isLocalMode && (
        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {featuredPlans.map((plan) => (
            <div key={plan.code} className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
              <div className="text-lg font-semibold">{plan.name}</div>
              <div className="mt-3 text-3xl font-semibold">{price(plan)}</div>
              <p className="mt-3 min-h-12 text-sm leading-6 text-[var(--muted)]">{planCopy[plan.code]}</p>
              <div className="mt-5 space-y-2 text-sm text-[var(--muted)]">
                <div>AI 工具：{plan.maxAiTools === "unlimited" ? "不限" : `${plan.maxAiTools} 个`}</div>
                <div>提醒：{plan.maxReminders === "unlimited" ? "不限" : `${plan.maxReminders} 个`}</div>
                <div>团队成员：{plan.maxTeamMembers === "unlimited" ? "不限" : `${plan.maxTeamMembers} 人`}</div>
                <div>导出：{plan.allowExport ? "支持" : "不支持"}</div>
                <div>AI 成本报告：{plan.allowAiReport ? "支持" : "不支持"}</div>
              </div>
              {plan.code === "free" ? (
                <div className="btn-secondary mt-6 w-full cursor-default">当前可免费体验</div>
              ) : (
                <PricingUpgradeButton planCode={plan.code} />
              )}
            </div>
          ))}
        </section>
      )}

      {!isLocalMode && <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
          <div className="text-sm font-semibold text-signal-blue">Billing</div>
          <h3 className="mt-2 text-xl font-semibold">账单与会员记录</h3>
          <div className="mt-4 space-y-3">
            {billing?.orders.map((order) => (
              <div key={order.id} className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4 text-sm">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="font-semibold">{order.orderNo}</div>
                    <div className="text-[var(--muted)]">{order.plan?.name} · {order.paymentProvider}</div>
                  </div>
                  <div className="text-[var(--muted)]">{order.status} · {order.amount === "custom" ? "custom" : `¥${order.amount}`}</div>
                </div>
              </div>
            ))}
            {billing && !billing.orders.length && <div className="text-sm text-[var(--muted)]">暂无订单。</div>}
          </div>
          <div className="mt-5 border-t border-[var(--line)] pt-4">
            <div className="mb-3 font-semibold">支付记录</div>
            <div className="space-y-2 text-sm text-[var(--muted)]">
              {billing?.transactions.map((item) => (
                <div key={item.id}>{item.provider} · {item.status} · {item.amount === "custom" ? "custom" : `¥${item.amount}`}</div>
              ))}
              {billing && !billing.transactions.length && <div>暂无支付记录。</div>}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
          <div className="text-sm font-semibold text-signal-blue">Team</div>
          <h3 className="mt-2 text-xl font-semibold">团队版</h3>
          <p className="mt-3 text-sm leading-7 text-[var(--muted)]">
            团队版支持一个团队、最多 20 名成员、成员邀请、部门预算、团队报告和发票归档，适合工作室与小团队统一治理 AI 工具成本。
          </p>
          <div className="mt-5 grid gap-3">
            {[
              ["权限角色", "owner / admin / member / viewer 分层管理。"],
              ["协作治理", "成员、部门预算、团队报告、发票归档和操作审计。"],
              ["企业版", enterprisePlan ? "企业版适合采购治理、预算诊断、私有化部署和咨询服务。" : "企业版可联系开通。"]
            ].map(([title, desc]) => (
              <div key={title} className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
                <div className="font-semibold">{title}</div>
                <div className="mt-1 text-sm leading-6 text-[var(--muted)]">{desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>}

      {!isLocalMode && <EnterpriseLeadForm />}
    </div>
  );
}

function RedeemCodeCard({ onRedeemed }: { onRedeemed: () => Promise<void> }) {
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function redeem() {
    setLoading(true);
    setMessage("");
    try {
      const response = await fetch("/api/redeem-code", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ code })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "兑换失败。");
      setCode("");
      setMessage(`兑换成功，会员有效期已更新至 ${dateText(data.currentPeriodEnd)}。`);
      await onRedeemed();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : "兑换失败。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="rounded-2xl border border-signal-emerald/25 bg-signal-emerald/10 p-5 shadow-soft">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="text-sm font-semibold text-signal-emerald">兑换码</div>
          <h3 className="mt-2 text-xl font-semibold">输入兑换码获得免费会员</h3>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
            有效兑换码可获得 1 个月、1 季度、半年或 1 年免费会员；兑换成功后会直接开通或顺延当前会员。
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:max-w-xl sm:flex-row">
          <input value={code} onChange={(event) => setCode(event.target.value)} className="field" placeholder="输入兑换码" />
          <button onClick={redeem} disabled={loading} className="btn-primary shrink-0 disabled:opacity-60">
            {loading ? "兑换中..." : "立即兑换"}
          </button>
        </div>
      </div>
      {message && <div className="mt-3 rounded-xl bg-[var(--panel)] px-4 py-3 text-sm text-[var(--text)]">{message}</div>}
    </section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
      <div className="text-xs text-[var(--muted)]">{label}</div>
      <div className="mt-2 break-all font-semibold">{value}</div>
    </div>
  );
}
