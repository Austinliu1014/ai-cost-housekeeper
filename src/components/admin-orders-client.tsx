"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Order, PaymentProof, Plan, User } from "@/lib/types";

type AdminOrder = Order & {
  plan?: Plan;
  user?: User;
  paymentProofs?: PaymentProof[];
  latestPaymentProof?: PaymentProof;
};

const statusOptions: Array<[Order["status"] | "all", string]> = [
  ["all", "全部"],
  ["pending_payment", "待付款"],
  ["pending_review", "待审核"],
  ["paid", "已支付"],
  ["rejected", "已拒绝"],
  ["canceled", "已取消"]
];

const methodLabels: Record<string, string> = {
  wechat_qr: "微信",
  alipay_qr: "支付宝",
  bank_transfer: "对公转账",
  other: "其他"
};

function money(value: number | "custom" | undefined, currency = "CNY") {
  if (value === "custom") return "联系开通";
  if (typeof value !== "number") return "-";
  return `${currency === "CNY" ? "¥" : currency + " "}${value}`;
}

function defaultPeriodEnd(plan?: Plan) {
  const date = new Date();
  if (plan?.billingCycle === "yearly") date.setFullYear(date.getFullYear() + 1);
  else if (plan?.billingCycle === "monthly") date.setMonth(date.getMonth() + 1);
  else date.setFullYear(date.getFullYear() + 1);
  return date.toISOString().slice(0, 10);
}

export function AdminOrdersClient() {
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [status, setStatus] = useState<Order["status"] | "all">("all");
  const [selectedId, setSelectedId] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [manualEnd, setManualEnd] = useState("");
  const [manualUserId, setManualUserId] = useState("");
  const [manualPlanId, setManualPlanId] = useState("");
  const [manualStartAt, setManualStartAt] = useState(new Date().toISOString().slice(0, 10));
  const [manualNote, setManualNote] = useState("");
  const [notice, setNotice] = useState("");
  const selected = useMemo(() => orders.find((order) => order.id === selectedId) ?? orders[0], [orders, selectedId]);

  async function load(nextStatus = status) {
    const response = await fetch(`/api/admin/orders?status=${nextStatus}`);
    const data = await response.json();
    setNotice(response.ok ? "" : data.error ?? "没有管理员权限。");
    if (response.ok) {
      setOrders(data.orders ?? []);
      setPlans(data.plans ?? []);
      setUsers(data.users ?? []);
      if (!selectedId && data.orders?.[0]) setSelectedId(data.orders[0].id);
    }
  }

  useEffect(() => {
    load("all");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function changeStatus(nextStatus: Order["status"] | "all") {
    setStatus(nextStatus);
    setSelectedId("");
    await load(nextStatus);
  }

  async function review(orderId: string, decision: "approve" | "reject") {
    const response = await fetch("/api/admin/orders/review", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        orderId,
        decision,
        rejectReason,
        currentPeriodEnd: manualEnd ? new Date(manualEnd).toISOString() : ""
      })
    });
    const data = await response.json();
    setNotice(response.ok ? "订单已处理。" : data.error ?? "处理失败。");
    if (response.ok) {
      setRejectReason("");
      await load(status);
    }
  }

  async function manualOpen() {
    const response = await fetch("/api/admin/subscriptions/manual-open", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        userId: manualUserId,
        planId: manualPlanId,
        startAt: manualStartAt ? new Date(manualStartAt).toISOString() : "",
        endAt: manualEnd ? new Date(manualEnd).toISOString() : "",
        note: manualNote
      })
    });
    const data = await response.json();
    setNotice(response.ok ? "会员已手动开通。" : data.error ?? "手动开通失败。");
  }

  const proof = selected?.latestPaymentProof;
  const paidAmount = proof ? money(proof.amountPaid, selected?.currency) : "未提交";

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-sm font-semibold text-signal-blue">Admin</div>
          <h1 className="mt-2 text-3xl font-semibold">订单审核</h1>
          <p className="mt-2 text-sm leading-6 text-[var(--muted)]">查看付款凭证、审核通过、审核拒绝，或为线下客户手动开通会员。</p>
        </div>
        <Link href="/" className="btn-secondary">返回工作台</Link>
      </div>
      {notice && <div className="mb-4 rounded-xl bg-signal-blue/10 px-4 py-3 text-sm text-signal-blue">{notice}</div>}

      <section className="mb-5 flex flex-wrap gap-2">
        {statusOptions.map(([value, label]) => (
          <button
            key={value}
            onClick={() => changeStatus(value)}
            className={value === status ? "btn-primary" : "btn-secondary"}
          >
            {label}
          </button>
        ))}
      </section>

      <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
          <h2 className="text-lg font-semibold">订单列表</h2>
          <div className="mt-4 space-y-3">
            {orders.map((order) => (
              <button
                key={order.id}
                onClick={() => {
                  setSelectedId(order.id);
                  setManualEnd(defaultPeriodEnd(order.plan));
                }}
                className={`block w-full rounded-xl border p-4 text-left transition ${
                  selected?.id === order.id ? "border-signal-blue bg-signal-blue/10" : "border-[var(--line)] bg-[var(--panel-strong)]"
                }`}
              >
                <div className="font-semibold">{order.orderNo} · {order.status}</div>
                <div className="mt-1 text-sm text-[var(--muted)]">
                  {order.user?.email} · {order.plan?.name} · 应付 {money(order.amount, order.currency)}
                </div>
                <div className="mt-1 text-sm text-[var(--muted)]">实付：{order.latestPaymentProof ? money(order.latestPaymentProof.amountPaid, order.currency) : "未提交"}</div>
              </button>
            ))}
            {!orders.length && (
              <div className="text-sm leading-6 text-[var(--muted)]">
                暂无订单。用户提交手动支付后，可在这里查看付款凭证、审核通过或拒绝，并手动开通会员。
              </div>
            )}
          </div>
        </section>

        <section className="space-y-5">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
            <h2 className="text-lg font-semibold">订单详情</h2>
            {selected ? (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Info label="用户账号" value={selected.user?.email ?? selected.userId} />
                <Info label="套餐名称" value={selected.plan?.name ?? selected.planId} />
                <Info label="应付金额" value={money(selected.amount, selected.currency)} />
                <Info label="实付金额" value={paidAmount} />
                <Info label="付款方式" value={proof ? methodLabels[proof.paymentMethod] ?? proof.paymentMethod : "未提交"} />
                <Info label="付款时间" value={proof?.paidAtUserInput ?? "未提交"} />
                <Info label="付款昵称/账号" value={[proof?.payerName, proof?.payerAccount].filter(Boolean).join(" / ") || "未提交"} />
                <Info label="订单状态" value={selected.status} />
              </div>
            ) : (
              <div className="mt-3 text-sm text-[var(--muted)]">请选择一个订单。</div>
            )}
            {proof?.note && <div className="mt-4 rounded-xl bg-ink-100 p-4 text-sm leading-6 text-[var(--muted)] dark:bg-ink-900">备注：{proof.note}</div>}
            {proof?.proofImageUrl && (
              <div className="mt-4">
                <div className="mb-2 text-sm font-semibold">付款凭证截图</div>
                <a href={proof.proofImageUrl} target="_blank" rel="noreferrer" className="text-sm text-signal-blue">新窗口查看付款截图</a>
                <img src={proof.proofImageUrl} alt="付款凭证截图" className="mt-3 max-h-96 rounded-xl border border-[var(--line)] bg-white object-contain" />
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
            <h2 className="text-lg font-semibold">审核操作</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">手动修改会员到期时间</span>
                <input type="date" value={manualEnd} onChange={(event) => setManualEnd(event.target.value)} className="field" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">拒绝原因</span>
                <input value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} className="field" placeholder="金额不符、截图不清晰等" />
              </label>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <button disabled={!selected || selected.status === "paid"} onClick={() => selected && review(selected.id, "approve")} className="btn-primary disabled:opacity-60">
                审核通过
              </button>
              <button disabled={!selected || selected.status === "paid"} onClick={() => selected && review(selected.id, "reject")} className="btn-danger disabled:opacity-60">
                审核拒绝
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
            <h2 className="text-lg font-semibold">手动开通会员</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">用户</span>
                <select value={manualUserId} onChange={(event) => setManualUserId(event.target.value)} className="field">
                  <option value="">选择用户</option>
                  {users.map((user) => <option key={user.id} value={user.id}>{user.email}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">套餐</span>
                <select value={manualPlanId} onChange={(event) => setManualPlanId(event.target.value)} className="field">
                  <option value="">选择套餐</option>
                  {plans.filter((plan) => plan.code !== "free").map((plan) => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">开始时间</span>
                <input type="date" value={manualStartAt} onChange={(event) => setManualStartAt(event.target.value)} className="field" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">结束时间</span>
                <input type="date" value={manualEnd} onChange={(event) => setManualEnd(event.target.value)} className="field" />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-2 block text-sm font-semibold">备注</span>
                <input value={manualNote} onChange={(event) => setManualNote(event.target.value)} className="field" placeholder="线下收款、赠送试用、补偿延期等" />
              </label>
            </div>
            <button onClick={manualOpen} className="btn-primary mt-4">确认开通</button>
          </div>
        </section>
      </div>
    </main>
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
