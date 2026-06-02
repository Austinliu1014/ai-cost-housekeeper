"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { Order, PaymentTransaction, Plan, UserSubscription } from "@/lib/types";

type BillingData = {
  account: { plan: Plan; userSubscription: UserSubscription };
  orders: Array<Order & { plan?: Plan }>;
  transactions: PaymentTransaction[];
};

export function BillingClient() {
  const [data, setData] = useState<BillingData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/billing")
      .then(async (response) => {
        const json = await response.json();
        if (!response.ok) throw new Error(json.error ?? "读取账单失败。");
        setData(json);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "读取账单失败。"));
  }, []);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-signal-blue">Billing</div>
          <h1 className="mt-2 text-3xl font-semibold">账单与会员</h1>
        </div>
        <Link href="/pricing" className="btn-primary">续费 / 升级</Link>
      </div>
      {error && <div className="rounded-xl bg-signal-rose/10 px-4 py-3 text-sm text-signal-rose">{error}</div>}
      {data && (
        <div className="space-y-5">
          <section className="grid gap-4 md:grid-cols-3">
            <Info label="当前套餐" value={data.account.plan.name} />
            <Info label="会员状态" value={data.account.userSubscription.status} />
            <Info label="到期时间" value={new Date(data.account.userSubscription.currentPeriodEnd).toLocaleDateString("zh-CN")} />
          </section>
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
            <div className="mb-4 font-semibold">订单记录</div>
            <div className="space-y-3">
              {data.orders.map((order) => (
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
              {!data.orders.length && <div className="text-sm text-[var(--muted)]">暂无订单。</div>}
            </div>
          </section>
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
            <div className="mb-4 font-semibold">支付记录</div>
            <div className="space-y-2 text-sm text-[var(--muted)]">
              {data.transactions.map((item) => (
                <div key={item.id}>{item.provider} · {item.status} · {item.amount === "custom" ? "custom" : `¥${item.amount}`}</div>
              ))}
              {!data.transactions.length && <div>暂无支付记录。</div>}
            </div>
            <div className="mt-4 text-xs text-[var(--muted)]">取消自动续费、发票申请、支付回调查询已预留。</div>
          </section>
        </div>
      )}
    </main>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
      <div className="text-sm text-[var(--muted)]">{label}</div>
      <div className="mt-2 text-lg font-semibold">{value}</div>
    </div>
  );
}
