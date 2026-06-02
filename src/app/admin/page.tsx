import Link from "next/link";

export default function AdminPage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <div className="text-sm font-semibold text-signal-blue">Admin</div>
        <h1 className="mt-2 text-3xl font-semibold">管理员后台</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
          这里集中放置订单审核、会员开通和企业线索管理入口。只有 admin / super_admin 账号可以访问具体后台数据。
        </p>
      </div>
      <section className="grid gap-4 md:grid-cols-2">
        <Link href="/admin/orders" className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft transition hover:-translate-y-0.5">
          <div className="text-xl font-semibold">订单审核</div>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">查看付款凭证、审核通过或拒绝订单，并自动开通会员权限。</p>
        </Link>
        <Link href="/admin/leads" className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft transition hover:-translate-y-0.5">
          <div className="text-xl font-semibold">企业线索</div>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">查看企业诊断预约，跟进企业版和私有化部署线索。</p>
        </Link>
      </section>
    </main>
  );
}
