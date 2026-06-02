export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <section className="max-w-md rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-6 text-center shadow-soft">
        <h1 className="text-2xl font-semibold">当前处于离线状态</h1>
        <p className="mt-3 text-sm leading-6 text-[var(--muted)]">
          AI 成本管家已缓存基础页面。涉及账号、订单、付款和订阅数据的操作需要恢复网络后继续。
        </p>
      </section>
    </main>
  );
}
