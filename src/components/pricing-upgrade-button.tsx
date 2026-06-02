"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { PlanCode } from "@/lib/types";

export function PricingUpgradeButton({ planCode }: { planCode: PlanCode }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function createOrder() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/payments/create", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ planCode, provider: "manual" })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "创建订单失败。");
      router.push(`/checkout/${data.order.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建订单失败。");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-6">
      <button type="button" onClick={createOrder} disabled={loading} className="btn-primary w-full disabled:opacity-60">
        {loading ? "正在创建订单..." : "立即升级"}
      </button>
      {error && <div className="mt-2 text-xs leading-5 text-signal-rose">{error}</div>}
    </div>
  );
}
