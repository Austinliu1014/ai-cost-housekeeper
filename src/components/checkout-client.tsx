"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type {
  ManualPaymentMethod,
  Order,
  PaymentProof,
  PaymentSettings,
  Plan,
  PlanCode,
  User
} from "@/lib/types";

type CheckoutOrder = Order & {
  plan?: Plan;
  user?: User;
  paymentProofs?: PaymentProof[];
  latestPaymentProof?: PaymentProof;
};

const methodLabels: Record<ManualPaymentMethod, string> = {
  wechat_qr: "微信",
  alipay_qr: "支付宝",
  bank_transfer: "对公转账",
  other: "其他"
};

const statusCopy: Record<Order["status"], string> = {
  pending_payment: "请扫码付款并上传凭证。",
  pending_review: "凭证已提交，等待管理员审核。",
  paid: "已开通会员。",
  rejected: "审核未通过，请重新提交或联系客服。",
  canceled: "订单已取消。",
  refunded: "订单已退款。"
};

function money(value: number | "custom" | undefined, currency = "CNY") {
  if (value === "custom") return "联系开通";
  if (typeof value !== "number") return "-";
  return `${currency === "CNY" ? "¥" : currency + " "}${value}`;
}

function periodText(plan?: Plan) {
  if (!plan) return "-";
  if (plan.billingCycle === "monthly") return "审核通过后 1 个月";
  if (plan.billingCycle === "yearly") return "审核通过后 1 年";
  if (plan.billingCycle === "custom") return "管理员手动设置";
  return "长期";
}

function defaultPaymentSettings(): PaymentSettings {
  return {
    id: "fallback",
    wechatQrUrl: process.env.NEXT_PUBLIC_WECHAT_QR_URL || "/payment/wechat-qr.png",
    alipayQrUrl: process.env.NEXT_PUBLIC_ALIPAY_QR_URL || "/payment/alipay-qr.png",
    bankAccountName: "",
    bankAccountNo: "",
    bankName: "",
    paymentInstruction: "付款备注请填写：注册邮箱 + 套餐名称。例如：test@example.com Pro年付。",
    updatedAt: ""
  };
}

export function CheckoutClient({ orderId }: { orderId?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const planCode = (params.get("plan") || "pro_monthly") as PlanCode;
  const [plans, setPlans] = useState<Plan[]>([]);
  const [order, setOrder] = useState<CheckoutOrder | null>(null);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>(defaultPaymentSettings);
  const [amountPaid, setAmountPaid] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<ManualPaymentMethod>("wechat_qr");
  const [payerName, setPayerName] = useState("");
  const [payerAccount, setPayerAccount] = useState("");
  const [paidAtUserInput, setPaidAtUserInput] = useState(() => new Date().toISOString().slice(0, 16));
  const [proofImageUrl, setProofImageUrl] = useState("");
  const [note, setNote] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const selectedPlan = useMemo(() => plans.find((item) => item.code === planCode), [planCode, plans]);
  const plan = order?.plan ?? selectedPlan;

  useEffect(() => {
    fetch("/api/plans").then((res) => res.json()).then((data) => setPlans(data.plans ?? []));
  }, []);

  useEffect(() => {
    if (!orderId) return;
    fetch(`/api/orders/${orderId}`)
      .then((res) => res.json().then((data) => ({ ok: res.ok, data })))
      .then(({ ok, data }) => {
        if (!ok) throw new Error(data.error ?? "订单不存在。");
        setOrder(data.order);
        setPaymentSettings(data.paymentSettings ?? defaultPaymentSettings());
        if (typeof data.order?.amount === "number") setAmountPaid(String(data.order.amount));
      })
      .catch((err) => setNotice(err instanceof Error ? err.message : "读取订单失败。"));
  }, [orderId]);

  async function createOrder() {
    setLoading(true);
    setNotice("");
    try {
      const response = await fetch("/api/payments/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ planCode, provider: "manual" })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "创建订单失败。");
      router.replace(`/checkout/${data.order.id}`);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "创建订单失败。");
    } finally {
      setLoading(false);
    }
  }

  async function uploadProof(file: File) {
    setNotice("");
    const form = new FormData();
    form.append("file", file);
    form.append("purpose", "payment_proof");
    const response = await fetch("/api/uploads", { method: "POST", body: form });
    const data = await response.json();
    if (response.ok) setProofImageUrl(data.url);
    else setNotice(data.error ?? "上传失败。");
  }

  async function submitProof() {
    if (!order) return;
    setLoading(true);
    setNotice("");
    try {
      const response = await fetch("/api/payments/manual-submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          orderId: order.id,
          amountPaid: Number(amountPaid),
          paymentMethod,
          payerName,
          payerAccount,
          paidAtUserInput,
          proofImageUrl,
          note
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "提交失败。");
      setOrder(data.order);
      setNotice("付款凭证已提交，管理员审核通过后将自动开通会员权限。");
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "提交失败。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="text-sm font-semibold text-signal-blue">Checkout</div>
          <h1 className="mt-2 text-3xl font-semibold">扫码付款后上传付款凭证</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[var(--muted)]">
            当前为人工审核开通模式。请扫码完成付款，并上传付款截图。管理员审核通过后，系统将自动为当前登录账号开通对应会员权限。
          </p>
        </div>
        <Link href="/pricing" className="btn-secondary">返回价格页</Link>
      </div>

      {!order && (
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
          <div className="grid gap-4 sm:grid-cols-3">
            <Info label="套餐" value={selectedPlan?.name ?? planCode} />
            <Info label="应付金额" value={money(selectedPlan?.price, selectedPlan?.currency)} />
            <Info label="有效期" value={periodText(selectedPlan)} />
          </div>
          <button onClick={createOrder} disabled={loading} className="btn-primary mt-5 disabled:opacity-60">
            {loading ? "正在创建订单..." : "创建订单并进入付款"}
          </button>
        </section>
      )}

      {order && (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <section className="space-y-5">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
              <h2 className="text-lg font-semibold">订单信息</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Info label="订单号" value={order.orderNo} />
                <Info label="套餐名称" value={plan?.name ?? order.planId} />
                <Info label="应付金额" value={money(order.amount, order.currency)} />
                <Info label="有效期" value={periodText(plan)} />
                <Info label="当前订单状态" value={order.status} />
                <Info label="审核状态" value={statusCopy[order.status]} />
              </div>
              {order.status === "rejected" && order.rejectReason && (
                <div className="mt-4 rounded-xl bg-signal-rose/10 px-4 py-3 text-sm leading-6 text-signal-rose">
                  付款凭证审核未通过，原因：{order.rejectReason}。请核对付款金额、付款时间和截图后重新提交。
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
              <h2 className="text-lg font-semibold">收款方式</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <QrCard title="微信收款二维码" src={paymentSettings.wechatQrUrl} />
                <QrCard title="支付宝收款二维码" src={paymentSettings.alipayQrUrl} />
              </div>
              <div className="mt-4 rounded-xl bg-ink-100 p-4 text-sm leading-7 text-[var(--muted)] dark:bg-ink-900">
                <div className="font-semibold text-[var(--text)]">付款备注请填写：</div>
                <div>注册邮箱 + 套餐名称</div>
                <div>例如：test@example.com Pro年付</div>
                <div>如果忘记备注，请在提交凭证时填写付款昵称、付款时间和金额，方便管理员核对。</div>
                {(paymentSettings.bankAccountName || paymentSettings.bankAccountNo || paymentSettings.bankName) && (
                  <div className="mt-2">
                    对公转账：{paymentSettings.bankName} {paymentSettings.bankAccountName} {paymentSettings.bankAccountNo}
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
            <h2 className="text-lg font-semibold">付款凭证上传表单</h2>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
              通常审核通过后，会员权限会自动开通。请确保付款账号、金额、截图清晰准确。
            </p>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">实付金额</span>
                <input value={amountPaid} onChange={(event) => setAmountPaid(event.target.value)} className="field" inputMode="decimal" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">支付方式</span>
                <select value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as ManualPaymentMethod)} className="field">
                  {Object.entries(methodLabels).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">付款时间</span>
                <input type="datetime-local" value={paidAtUserInput} onChange={(event) => setPaidAtUserInput(event.target.value)} className="field" />
              </label>
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">付款昵称/付款账号</span>
                <input value={payerName} onChange={(event) => setPayerName(event.target.value)} className="field" placeholder="微信昵称、支付宝账号或转账户名" />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-2 block text-sm font-semibold">付款账号补充</span>
                <input value={payerAccount} onChange={(event) => setPayerAccount(event.target.value)} className="field" placeholder="可填写手机号后四位、邮箱或付款账号后四位" />
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-2 block text-sm font-semibold">上传截图</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) uploadProof(file);
                  }}
                  className="field py-2"
                />
              </label>
              {proofImageUrl && (
                <div className="sm:col-span-2 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-3 text-sm">
                  已上传：<a href={proofImageUrl} target="_blank" className="text-signal-blue" rel="noreferrer">查看付款截图</a>
                </div>
              )}
              <label className="block sm:col-span-2">
                <span className="mb-2 block text-sm font-semibold">备注</span>
                <textarea value={note} onChange={(event) => setNote(event.target.value)} className="field min-h-24 py-3" />
              </label>
            </div>
            <button
              onClick={submitProof}
              disabled={loading || order.status === "paid" || order.status === "canceled"}
              className="btn-primary mt-5 disabled:opacity-60"
            >
              {loading ? "正在提交..." : "提交付款凭证"}
            </button>
            {notice && <div className="mt-4 rounded-xl bg-signal-blue/10 px-4 py-3 text-sm leading-6 text-signal-blue">{notice}</div>}
            {order.latestPaymentProof && (
              <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4 text-sm leading-6 text-[var(--muted)]">
                最新凭证：{methodLabels[order.latestPaymentProof.paymentMethod]} · 实付 {money(order.latestPaymentProof.amountPaid, order.currency)} · {order.latestPaymentProof.status}
              </div>
            )}
          </section>
        </div>
      )}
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

function QrCard({ title, src }: { title: string; src: string }) {
  const [failed, setFailed] = useState(false);
  const shouldShowImage = src && !failed;

  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
      <div className="font-semibold">{title}</div>
      {shouldShowImage ? (
        <img
          src={src}
          alt={title}
          onError={() => setFailed(true)}
          className="mt-3 aspect-square w-full rounded-lg border border-[var(--line)] bg-white object-contain p-2"
        />
      ) : (
        <div className="mt-3 flex aspect-square items-center justify-center rounded-lg border border-dashed border-[var(--line)] bg-ink-100 p-4 text-center text-sm leading-6 text-[var(--muted)] dark:bg-ink-900">
          {src ? `未找到图片：${src}` : "请配置收款二维码图片"}
        </div>
      )}
    </div>
  );
}
