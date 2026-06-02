"use client";

import { useState } from "react";

const fields = [
  ["companyName", "企业名称"],
  ["contactName", "联系人"],
  ["phone", "手机"],
  ["wechat", "微信"],
  ["email", "邮箱"],
  ["teamSize", "团队人数"],
  ["aiToolCount", "当前 AI 工具数量"],
  ["monthlyAiBudget", "每月 AI 预算"]
] as const;

export function EnterpriseLeadForm() {
  const [form, setForm] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");

  async function submit() {
    setNotice("");
    const response = await fetch("/api/enterprise-leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(form)
    });
    setNotice(response.ok ? "已提交，我们会尽快联系你。" : "提交失败，请补充企业名称和联系人。");
    if (response.ok) setForm({});
  }

  return (
    <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
      <div className="text-lg font-semibold">企业 AI 工具采购和成本诊断</div>
      <div className="mt-1 text-sm text-[var(--muted)]">适合企业采购治理、预算梳理、私有化部署和咨询服务。</div>
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        {fields.map(([key, label]) => (
          <label key={key} className="block">
            <span className="mb-2 block text-sm font-semibold">{label}</span>
            <input
              value={form[key] ?? ""}
              onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))}
              className="field"
            />
          </label>
        ))}
        <label className="block md:col-span-2">
          <span className="mb-2 block text-sm font-semibold">主要需求</span>
          <textarea
            value={form.needs ?? ""}
            onChange={(event) => setForm((current) => ({ ...current, needs: event.target.value }))}
            className="field min-h-28 resize-y py-3"
          />
        </label>
      </div>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <button onClick={submit} className="btn-primary">
          预约诊断
        </button>
        {notice && <span className="text-sm text-[var(--muted)]">{notice}</span>}
      </div>
    </section>
  );
}
