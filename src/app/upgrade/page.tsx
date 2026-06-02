import Link from "next/link";

export default function UpgradePage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-6 shadow-soft">
        <div className="text-sm font-semibold text-signal-blue">Upgrade</div>
        <h1 className="mt-2 text-3xl font-semibold">升级 AI 成本管家</h1>
        <div className="mt-3 text-xl font-semibold">你的 AI 工具已经超过免费版上限</div>
        <p className="mt-4 text-sm leading-7 text-[var(--muted)]">
          升级 Pro 后，可以无限管理 AI 工具、AI 会员、API 余额、Token 成本和订阅到期时间，并解锁导出数据、完整 AI 成本报告、API 用量同步等能力。
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/pricing" className="btn-primary">升级 Pro</Link>
          <Link href="/" className="btn-secondary">稍后再说</Link>
        </div>
      </section>
      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["无限工具", "不再受 5 个工具限制，完整记录所有 AI 平台。"],
          ["成本报告", "按平台、应用方向、工具入口拆解月度和年度成本。"],
          ["到期提醒", "到期、余额、闲置、低价值评分提醒持续保留。"],
          ["团队版", "需要成员协作、部门预算和团队报告时，可升级团队版。"]
        ].map(([title, desc]) => (
          <div key={title} className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
            <div className="font-semibold">{title}</div>
            <div className="mt-2 text-sm leading-6 text-[var(--muted)]">{desc}</div>
          </div>
        ))}
      </section>
    </main>
  );
}
