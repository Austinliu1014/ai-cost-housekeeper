import Link from "next/link";

export function SiteFooter() {
  const icp = process.env.NEXT_PUBLIC_ICP_NUMBER;
  const police = process.env.NEXT_PUBLIC_POLICE_RECORD_NUMBER;

  return (
    <footer className="border-t border-[var(--line)] bg-[var(--panel)] px-4 py-6 text-sm text-[var(--muted)] sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          <Link href="/terms">用户协议</Link>
          <Link href="/privacy">隐私政策</Link>
          <Link href="/membership">会员服务协议</Link>
          <Link href="/security">数据安全</Link>
          <a href="mailto:support@example.com">联系我们</a>
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-2">
          {icp && <span>{icp}</span>}
          {police && <span>{police}</span>}
        </div>
      </div>
    </footer>
  );
}
