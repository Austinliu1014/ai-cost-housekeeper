import Link from "next/link";

export default function TeamPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-6 shadow-soft">
        <div className="text-sm font-semibold text-signal-blue">Team</div>
        <h1 className="mt-2 text-3xl font-semibold">团队协作</h1>
        <div className="mt-3 text-xl font-semibold">团队版能力预留</div>
        <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--muted)]">
          团队版将支持一个团队、最多 20 名成员、成员邀请、部门预算、团队报告和发票归档。免费版和个人 Pro 可查看说明，创建团队需要升级团队版。
        </p>
        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link href="/pricing" className="btn-primary">升级团队版</Link>
          <Link href="/" className="btn-secondary">返回工作台</Link>
        </div>
      </section>
      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          ["权限角色", "owner / admin / member / viewer 分层管理。"],
          ["数据隔离", "个人数据与团队数据分开，团队成员只能访问所在团队。"],
          ["协作治理", "成员、部门预算、团队报告、发票归档和操作审计。"]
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
