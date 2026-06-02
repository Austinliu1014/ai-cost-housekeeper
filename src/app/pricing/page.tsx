import Link from "next/link";
import { EnterpriseLeadForm } from "@/components/enterprise-lead-form";
import { PricingUpgradeButton } from "@/components/pricing-upgrade-button";
import { defaultPlans } from "@/lib/defaults";

const copy: Record<string, string> = {
  free: "适合轻度体验，最多管理 5 个 AI 工具",
  pro_monthly: "适合 AI 重度个人用户，管理无限工具、到期提醒、成本报告",
  pro_yearly: "适合 AI 重度个人用户，管理无限工具、到期提醒、成本报告",
  team_monthly: "适合工作室和小团队，支持成员、部门预算、团队报告",
  team_yearly: "适合工作室和小团队，支持成员、部门预算、团队报告",
  enterprise: "适合企业 AI 工具采购、预算治理、私有化部署和咨询服务"
};

function price(plan: (typeof defaultPlans)[number]) {
  if (plan.price === "custom") return "联系销售";
  if (plan.price === 0) return "免费";
  return `¥${plan.price}${plan.billingCycle === "monthly" ? " / 月" : plan.billingCycle === "yearly" ? " / 年" : ""}`;
}

export default function PricingPage() {
  if (process.env.DEPLOY_MODE !== "saas") {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-6 shadow-soft">
          <div className="text-sm font-semibold text-signal-emerald">Local Mode</div>
          <h1 className="mt-2 text-3xl font-semibold">本地模式不启用价格和支付入口</h1>
          <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
            当前 `DEPLOY_MODE=local`，适合个人电脑本地使用：自动使用本地默认账号，不需要注册登录，也不会创建订单或收取费用。切换到 `DEPLOY_MODE=saas` 后，价格页、订单、付款凭证和管理员审核流程会启用。
          </p>
          <Link href="/" className="btn-primary mt-6">返回工作台</Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-sm font-semibold text-signal-blue">Pricing</div>
          <h1 className="mt-2 text-3xl font-semibold">选择适合你的 AI 成本治理方案</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">
            免费体验、本地部署和 SaaS 订阅可以共存。订单金额以后端套餐为准，自动支付回调后续接入。
          </p>
        </div>
        <Link href="/" className="btn-secondary">返回工作台</Link>
      </div>
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {defaultPlans.map((plan) => (
          <div key={plan.code} className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
            <div className="text-lg font-semibold">{plan.name}</div>
            <div className="mt-3 text-3xl font-semibold">{price(plan)}</div>
            <p className="mt-3 min-h-12 text-sm leading-6 text-[var(--muted)]">{copy[plan.code]}</p>
            <div className="mt-5 space-y-2 text-sm text-[var(--muted)]">
              <div>AI 工具：{plan.maxAiTools === "unlimited" ? "不限" : `${plan.maxAiTools} 个`}</div>
              <div>提醒：{plan.maxReminders === "unlimited" ? "不限" : `${plan.maxReminders} 个`}</div>
              <div>团队成员：{plan.maxTeamMembers === "unlimited" ? "不限" : `${plan.maxTeamMembers} 人`}</div>
              <div>导出：{plan.allowExport ? "支持" : "不支持"}</div>
              <div>AI 成本报告：{plan.allowAiReport ? "支持" : "不支持"}</div>
            </div>
            {plan.code === "enterprise" ? (
              <a href="#enterprise-lead" className="btn-secondary mt-6 w-full">预约诊断</a>
            ) : plan.code === "free" ? (
              <Link href="/" className="btn-secondary mt-6 w-full">开始免费使用</Link>
            ) : (
              <PricingUpgradeButton planCode={plan.code} />
            )}
          </div>
        ))}
      </section>
      <div id="enterprise-lead" className="mt-8">
        <EnterpriseLeadForm />
      </div>
    </main>
  );
}
