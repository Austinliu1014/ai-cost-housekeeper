"use client";

import { useEffect, useState } from "react";
import type { EnterpriseLead, EnterpriseLeadStatus } from "@/lib/types";

const statuses: EnterpriseLeadStatus[] = ["new", "contacted", "qualified", "converted", "closed"];

export function AdminLeadsClient() {
  const [leads, setLeads] = useState<EnterpriseLead[]>([]);
  const [notice, setNotice] = useState("");

  async function load() {
    const response = await fetch("/api/enterprise-leads");
    const data = await response.json();
    setNotice(response.ok ? "" : data.error ?? "没有管理员权限。");
    if (response.ok) setLeads(data.leads ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  async function update(id: string, status: EnterpriseLeadStatus) {
    const response = await fetch("/api/enterprise-leads", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, status })
    });
    const data = await response.json();
    setNotice(response.ok ? "线索状态已更新。" : data.error ?? "更新失败。");
    await load();
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-semibold">企业诊断线索</h1>
      {notice && <div className="mt-4 rounded-xl bg-signal-blue/10 px-4 py-3 text-sm text-signal-blue">{notice}</div>}
      <section className="mt-6 space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
        {leads.map((lead) => (
          <div key={lead.id} className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <div className="font-semibold">{lead.companyName} · {lead.contactName}</div>
                <div className="mt-1 text-sm text-[var(--muted)]">{lead.phone} {lead.wechat} {lead.email}</div>
                <div className="mt-2 text-sm leading-6 text-[var(--muted)]">{lead.needs}</div>
              </div>
              <select value={lead.status} onChange={(event) => update(lead.id, event.target.value as EnterpriseLeadStatus)} className="field max-w-48">
                {statuses.map((status) => <option key={status}>{status}</option>)}
              </select>
            </div>
          </div>
        ))}
        {!leads.length && <div className="text-sm text-[var(--muted)]">暂无线索。</div>}
      </section>
    </main>
  );
}
