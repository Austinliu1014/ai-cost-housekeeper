"use client";

import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Bot,
  Boxes,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Database,
  Download,
  Gauge,
  KeyRound,
  LayoutDashboard,
  Link as LinkIcon,
  ListFilter,
  Network,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Wand2,
  X
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  agentBillingCycleLabels,
  agentBillingCycles,
  agentToolPresets,
  agentToolTypeLabels,
  agentToolTypes,
  agentUsageFrequencies,
  agentUsageFrequencyLabels,
  buildAgentToolInsights,
  commercialUseAllowedLabels,
  commercialUseAllowedValues,
  costSourceLabels,
  costSources,
  dataSensitivityLevelLabels,
  dataSensitivityLevels,
  deploymentTypeLabels,
  deploymentTypes,
  inferAgentRecommendation,
  keepRecommendationLabels,
  keepRecommendations,
  modelSourceLabels,
  modelSources,
  monthlyCostForAgentTool,
  pricingTypeLabels,
  pricingTypes,
  purchaseStatusLabels,
  purchaseStatuses
} from "@/lib/agent-tool-catalog";
import { currencies, type AgentTool, type AppSettings, type AISubscription, type ApiProvider, type ModelAsset, type ToolUseCase } from "@/lib/types";
import { cn, formatMoney } from "@/lib/utils";

type Workspace = {
  agentTools: AgentTool[];
  toolUseCases: ToolUseCase[];
  apiProviders: ApiProvider[];
  modelAssets: ModelAsset[];
  subscriptions: AISubscription[];
  settings: AppSettings;
};

type AgentToolDraft = Omit<AgentTool, "id" | "createdAt" | "updatedAt" | "createdByUserId" | "deletedAt"> & {
  id?: string;
};

type Tab = "agents" | "models" | "use-cases" | "analysis";

const emptyDraft: AgentToolDraft = {
  ownerType: "user",
  ownerId: "",
  name: "",
  vendor: "",
  officialUrl: "",
  description: "",
  toolType: "custom",
  logoUrl: "",
  tags: [],
  purchaseStatus: "unknown",
  pricingType: "unknown",
  priceAmount: 0,
  currency: "CNY",
  billingCycle: "none",
  purchaseDate: "",
  expiryDate: "",
  autoRenew: false,
  paymentMethod: "",
  accountIdentifier: "",
  modelSource: "unknown",
  costSource: "unknown",
  builtinModelName: "",
  builtinModelPrice: "",
  selectedModelId: "",
  selectedApiProviderId: "",
  allowExternalApiKey: false,
  allowBuiltinModel: true,
  allowLocalModel: false,
  allowModelSwitch: false,
  primaryDomain: "",
  useCaseIds: [],
  suitableTasks: [],
  unsuitableTasks: [],
  usageFrequency: "medium",
  monthlyUsageCount: 0,
  monthlyCostEstimate: 0,
  valueScore: 7,
  efficiencyScore: 7,
  costPerformanceScore: 7,
  keepRecommendation: "observe",
  replacementToolIds: [],
  deploymentType: "unknown",
  dataSensitivityLevel: "unknown",
  commercialUseAllowed: "unknown",
  notes: "",
  linkedSubscriptionId: ""
};

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      "content-type": "application/json",
      ...(init?.headers ?? {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? "请求失败。");
  return data as T;
}

export function AgentToolsClient() {
  const searchParams = useSearchParams();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [tab, setTab] = useState<Tab>("agents");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<AgentToolDraft>(emptyDraft);
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("全部");
  const [domainFilter, setDomainFilter] = useState("全部");
  const [statusFilter, setStatusFilter] = useState("全部");
  const [costFilter, setCostFilter] = useState("全部");
  const [modelFilter, setModelFilter] = useState("全部");

  async function refresh() {
    const data = await requestJson<Workspace>("/api/agent-tools");
    setWorkspace(data);
  }

  useEffect(() => {
    const nextTab = searchParams.get("tab");
    if (nextTab === "models" || nextTab === "use-cases" || nextTab === "analysis") setTab(nextTab);
    refresh()
      .catch((err) => setError(err instanceof Error ? err.message : "加载失败。"))
      .finally(() => setLoading(false));
  }, [searchParams]);

  useEffect(() => {
    const editId = searchParams.get("edit");
    if (!editId || !workspace) return;
    const tool = workspace.agentTools.find((item) => item.id === editId);
    if (tool) startEdit(tool);
  }, [searchParams, workspace]);

  const domains = useMemo(() => {
    const set = new Set(workspace?.toolUseCases.map((item) => item.domain) ?? []);
    workspace?.agentTools.forEach((tool) => {
      if (tool.primaryDomain) set.add(tool.primaryDomain);
    });
    return [...set].sort((a, b) => a.localeCompare(b, "zh-CN"));
  }, [workspace]);

  const filteredTools = useMemo(() => {
    const tools = workspace?.agentTools ?? [];
    return tools
      .filter((tool) => {
        const text = `${tool.name} ${tool.vendor} ${tool.description} ${tool.tags.join(" ")} ${tool.notes}`.toLowerCase();
        return text.includes(query.trim().toLowerCase());
      })
      .filter((tool) => typeFilter === "全部" || tool.toolType === typeFilter)
      .filter((tool) => domainFilter === "全部" || tool.primaryDomain === domainFilter)
      .filter((tool) => statusFilter === "全部" || tool.purchaseStatus === statusFilter)
      .filter((tool) => costFilter === "全部" || tool.costSource === costFilter)
      .filter((tool) => modelFilter === "全部" || tool.selectedModelId === modelFilter || tool.selectedApiProviderId === modelFilter)
      .sort((a, b) => {
        const costA = workspace ? monthlyCostForAgentTool(a, workspace.settings, workspace.subscriptions) : 0;
        const costB = workspace ? monthlyCostForAgentTool(b, workspace.settings, workspace.subscriptions) : 0;
        return costB - costA;
      });
  }, [costFilter, domainFilter, modelFilter, query, statusFilter, typeFilter, workspace]);

  const insights = useMemo(() => {
    if (!workspace) return null;
    return buildAgentToolInsights(workspace.agentTools, workspace.settings, workspace.subscriptions);
  }, [workspace]);

  function startCreate() {
    setDraft({
      ...emptyDraft,
      ownerId: "",
      useCaseIds: [],
      tags: [],
      suitableTasks: [],
      unsuitableTasks: [],
      replacementToolIds: []
    });
    setEditing(true);
    setTab("agents");
  }

  function startEdit(tool: AgentTool) {
    setDraft({ ...tool });
    setEditing(true);
    setTab("agents");
  }

  async function saveDraft() {
    if (!draft.name.trim()) {
      setNotice("请先填写工具名称。");
      return;
    }
    try {
      const payload = {
        ...draft,
        ownerId: draft.ownerId || undefined,
        priceAmount: Number(draft.priceAmount || 0),
        monthlyUsageCount: Number(draft.monthlyUsageCount || 0),
        monthlyCostEstimate: Number(draft.monthlyCostEstimate || 0),
        valueScore: Number(draft.valueScore || 1),
        efficiencyScore: Number(draft.efficiencyScore || 1),
        costPerformanceScore: Number(draft.costPerformanceScore || 1)
      };
      if (draft.id) {
        await requestJson(`/api/agent-tools/${draft.id}`, { method: "PATCH", body: JSON.stringify(payload) });
        setNotice("智能体/工具已更新。");
      } else {
        await requestJson("/api/agent-tools", { method: "POST", body: JSON.stringify(payload) });
        setNotice("智能体/工具已新增。");
      }
      await refresh();
      setEditing(false);
      setDraft(emptyDraft);
    } catch (err) {
      const message = err instanceof Error ? err.message : "保存失败。";
      if (message === "FREE_TOOL_LIMIT_REACHED") {
        setNotice("你的 AI 工具已经超过免费版上限，升级 Pro 后可以继续新增。");
      } else {
        setNotice(message);
      }
    }
  }

  async function deleteTool(id: string) {
    await requestJson(`/api/agent-tools/${id}`, { method: "DELETE" });
    await refresh();
    setNotice("工具已删除。");
  }

  async function exportCsv() {
    const response = await fetch("/api/agent-tools/export");
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "agent-tools.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-6 py-5 shadow-soft">
          <div className="flex items-center gap-3 text-sm text-[var(--muted)]">
            <Sparkles className="h-5 w-5 animate-pulse text-signal-blue" />
            正在加载 AI 工具资产
          </div>
        </div>
      </main>
    );
  }

  if (error || !workspace) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Panel title="加载失败">
          <div className="text-sm text-signal-rose">{error || "无法加载工具资产数据。"}</div>
          <Link href="/" className="btn-secondary mt-4">返回工作台</Link>
        </Panel>
      </main>
    );
  }

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="grid-paper pointer-events-none absolute inset-0" />
      <div className="relative flex min-h-screen">
        <AssetSidebar active={tab} onTab={setTab} />
        <section className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--panel)] px-4 py-3 backdrop-blur-xl sm:px-6">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <div className="flex items-center gap-2 text-sm text-[var(--muted)]">
                  <Boxes className="h-4 w-4 text-signal-blue" />
                  AI 工具资产
                </div>
                <h1 className="mt-1 text-xl font-semibold sm:text-2xl">智能体与工具资产管理</h1>
              </div>
              <div className="flex flex-wrap gap-2">
                <button onClick={exportCsv} className="btn-secondary">
                  <Download className="h-4 w-4" />
                  导出 CSV
                </button>
                <button onClick={startCreate} className="btn-primary">
                  <Plus className="h-4 w-4" />
                  新增智能体/工具
                </button>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:hidden">
              <TabButton active={tab === "agents"} icon={Bot} label="智能体与工具" onClick={() => setTab("agents")} />
              <TabButton active={tab === "models"} icon={Network} label="模型绑定" onClick={() => setTab("models")} />
              <TabButton active={tab === "use-cases"} icon={ListFilter} label="使用场景" onClick={() => setTab("use-cases")} />
              <TabButton active={tab === "analysis"} icon={BarChart3} label="成本分析" onClick={() => setTab("analysis")} />
            </div>
          </header>

          {notice && (
            <div className="mx-4 mt-4 flex items-center justify-between rounded-xl border border-signal-blue/20 bg-signal-blue/10 px-4 py-3 text-sm text-signal-blue sm:mx-6">
              <span>{notice}</span>
              <button onClick={() => setNotice("")} aria-label="关闭提示">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="flex-1 px-4 py-5 sm:px-6 lg:px-8">
            {editing ? (
              <AgentToolForm
                draft={draft}
                workspace={workspace}
                onChange={setDraft}
                onCancel={() => setEditing(false)}
                onSave={saveDraft}
              />
            ) : (
              <>
                {tab === "agents" && (
                  <AgentToolList
                    workspace={workspace}
                    insights={insights}
                    filteredTools={filteredTools}
                    query={query}
                    typeFilter={typeFilter}
                    domainFilter={domainFilter}
                    statusFilter={statusFilter}
                    costFilter={costFilter}
                    modelFilter={modelFilter}
                    domains={domains}
                    onQuery={setQuery}
                    onTypeFilter={setTypeFilter}
                    onDomainFilter={setDomainFilter}
                    onStatusFilter={setStatusFilter}
                    onCostFilter={setCostFilter}
                    onModelFilter={setModelFilter}
                    onCreate={startCreate}
                    onEdit={startEdit}
                    onDelete={deleteTool}
                  />
                )}
                {tab === "models" && <ModelBindingView workspace={workspace} onEdit={startEdit} />}
                {tab === "use-cases" && <UseCaseLibraryView useCases={workspace.toolUseCases} />}
                {tab === "analysis" && <AgentToolAnalysisView workspace={workspace} insights={insights} onEdit={startEdit} />}
              </>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function AgentToolList({
  workspace,
  insights,
  filteredTools,
  query,
  typeFilter,
  domainFilter,
  statusFilter,
  costFilter,
  modelFilter,
  domains,
  onQuery,
  onTypeFilter,
  onDomainFilter,
  onStatusFilter,
  onCostFilter,
  onModelFilter,
  onCreate,
  onEdit,
  onDelete
}: {
  workspace: Workspace;
  insights: ReturnType<typeof buildAgentToolInsights> | null;
  filteredTools: AgentTool[];
  query: string;
  typeFilter: string;
  domainFilter: string;
  statusFilter: string;
  costFilter: string;
  modelFilter: string;
  domains: string[];
  onQuery: (value: string) => void;
  onTypeFilter: (value: string) => void;
  onDomainFilter: (value: string) => void;
  onStatusFilter: (value: string) => void;
  onCostFilter: (value: string) => void;
  onModelFilter: (value: string) => void;
  onCreate: () => void;
  onEdit: (tool: AgentTool) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="space-y-5">
      <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft backdrop-blur-xl">
        <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
          <div>
            <div className="text-sm font-semibold text-signal-blue">智能体与工具</div>
            <p className="mt-2 max-w-4xl text-sm leading-7 text-[var(--muted)]">
              在这里统一管理你使用的 AI 智能体、AI 编程工具、自动化工具和低代码工具。你可以为每个工具配置适用领域、绑定模型、成本来源、使用频率和价值评分，从而判断哪些工具值得保留，哪些工具可以降级或取消。
            </p>
          </div>
          <button onClick={onCreate} className="btn-primary">
            <Plus className="h-4 w-4" />
            新增智能体/工具
          </button>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard title="工具总数" value={`${workspace.agentTools.length} 个`} icon={Boxes} tone="blue" />
        <MetricCard title="本月工具成本" value={formatMoney(insights?.totalMonthlyCost ?? 0)} icon={CircleDollarSign} tone="emerald" />
        <MetricCard title="建议保留" value={`${insights?.keepCount ?? 0} 个`} icon={CheckCircle2} tone="violet" />
        <MetricCard title="建议降级" value={`${insights?.downgradeCount ?? 0} 个`} icon={Gauge} tone="amber" />
        <MetricCard title="建议取消" value={`${insights?.cancelCount ?? 0} 个`} icon={AlertTriangle} tone="rose" />
      </section>

      <Panel title="筛选器">
        <div className="grid gap-3 xl:grid-cols-[1.4fr_180px_180px_180px_180px_220px]">
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input value={query} onChange={(event) => onQuery(event.target.value)} placeholder="搜索工具名称、厂商、标签或备注" className="field pl-9" />
          </label>
          <select value={typeFilter} onChange={(event) => onTypeFilter(event.target.value)} className="field">
            <option>全部</option>
            {agentToolTypes.map((item) => <option key={item} value={item}>{agentToolTypeLabels[item]}</option>)}
          </select>
          <select value={domainFilter} onChange={(event) => onDomainFilter(event.target.value)} className="field">
            <option>全部</option>
            {domains.map((item) => <option key={item}>{item}</option>)}
          </select>
          <select value={statusFilter} onChange={(event) => onStatusFilter(event.target.value)} className="field">
            <option>全部</option>
            {purchaseStatuses.map((item) => <option key={item} value={item}>{purchaseStatusLabels[item]}</option>)}
          </select>
          <select value={costFilter} onChange={(event) => onCostFilter(event.target.value)} className="field">
            <option>全部</option>
            {costSources.map((item) => <option key={item} value={item}>{costSourceLabels[item]}</option>)}
          </select>
          <select value={modelFilter} onChange={(event) => onModelFilter(event.target.value)} className="field">
            <option>全部</option>
            {workspace.apiProviders.map((provider) => <option key={provider.id} value={provider.id}>{provider.name}</option>)}
            {workspace.modelAssets.map((model) => <option key={model.id} value={model.id}>{model.name}</option>)}
          </select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-[var(--muted)]">
          <span className="rounded-full bg-ink-100 px-3 py-1 dark:bg-ink-900">当前结果：{filteredTools.length}</span>
          <span className="rounded-full bg-ink-100 px-3 py-1 dark:bg-ink-900">模型候选：{workspace.modelAssets.length}</span>
          <span className="rounded-full bg-ink-100 px-3 py-1 dark:bg-ink-900">使用场景：{workspace.toolUseCases.length}</span>
        </div>
      </Panel>

      <Panel title="智能体与工具列表">
        <div className="hidden overflow-hidden rounded-xl border border-[var(--line)] xl:block">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="bg-ink-100 text-xs text-[var(--muted)] dark:bg-ink-900">
              <tr>
                <th className="w-[17%] px-4 py-3">工具名称</th>
                <th className="w-[11%] px-4 py-3">工具类型</th>
                <th className="w-[10%] px-4 py-3">购买状态</th>
                <th className="w-[12%] px-4 py-3">成本来源</th>
                <th className="w-[13%] px-4 py-3">绑定模型</th>
                <th className="w-[12%] px-4 py-3">主要领域</th>
                <th className="w-[9%] px-4 py-3">月度成本</th>
                <th className="w-[8%] px-4 py-3">评分</th>
                <th className="w-[8%] px-4 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {filteredTools.map((tool) => (
                <tr key={tool.id} className="bg-[var(--panel-strong)] align-top">
                  <td className="px-4 py-4">
                    <Link href={`/ai-tools/agents/${tool.id}`} className="block min-w-0">
                      <span className="block truncate font-semibold text-signal-blue">{tool.name}</span>
                      <span className="block truncate text-xs text-[var(--muted)]">{tool.vendor || "未填写厂商"}</span>
                    </Link>
                  </td>
                  <td className="px-4 py-4 text-[var(--muted)]">{agentToolTypeLabels[tool.toolType]}</td>
                  <td className="px-4 py-4"><Badge tone={statusTone(tool.purchaseStatus)}>{purchaseStatusLabels[tool.purchaseStatus]}</Badge></td>
                  <td className="px-4 py-4 text-[var(--muted)]">{costSourceLabels[tool.costSource]}</td>
                  <td className="px-4 py-4 text-[var(--muted)]">{modelName(tool, workspace) || "未绑定"}</td>
                  <td className="px-4 py-4 text-[var(--muted)]">{tool.primaryDomain || "未标注"}</td>
                  <td className="px-4 py-4 font-semibold">{formatMoney(monthlyCostForAgentTool(tool, workspace.settings, workspace.subscriptions))}</td>
                  <td className="px-4 py-4">
                    <div className="font-semibold">{tool.valueScore}/10</div>
                    <div className="mt-1 text-xs text-[var(--muted)]">{keepRecommendationLabels[inferAgentRecommendation(tool, monthlyCostForAgentTool(tool, workspace.settings, workspace.subscriptions))]}</div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => onEdit(tool)} className="text-sm font-semibold text-signal-blue">编辑</button>
                      <button onClick={() => onDelete(tool.id)} className="text-sm font-semibold text-signal-rose">删除</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="grid gap-3 xl:hidden">
          {filteredTools.map((tool) => (
            <div key={tool.id} className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
              <div className="flex items-start justify-between gap-3">
                <Link href={`/ai-tools/agents/${tool.id}`} className="min-w-0">
                  <div className="truncate font-semibold text-signal-blue">{tool.name}</div>
                  <div className="mt-1 text-xs text-[var(--muted)]">{agentToolTypeLabels[tool.toolType]} · {tool.vendor || "未填写厂商"}</div>
                </Link>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-semibold">{formatMoney(monthlyCostForAgentTool(tool, workspace.settings, workspace.subscriptions))}</div>
                  <div className="mt-1 text-xs text-[var(--muted)]">{tool.valueScore}/10</div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone={statusTone(tool.purchaseStatus)}>{purchaseStatusLabels[tool.purchaseStatus]}</Badge>
                <Badge tone="blue">{costSourceLabels[tool.costSource]}</Badge>
                <Badge tone="muted">{tool.primaryDomain || "未标注领域"}</Badge>
              </div>
              <div className="mt-3 flex gap-2">
                <button onClick={() => onEdit(tool)} className="btn-secondary flex-1">编辑</button>
                <button onClick={() => onDelete(tool.id)} className="btn-danger flex-1">删除</button>
              </div>
            </div>
          ))}
        </div>
        {!filteredTools.length && (
          <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--panel-strong)] p-8 text-center text-sm text-[var(--muted)]">
            暂无智能体/工具资产，先新增一个常用工具。
          </div>
        )}
      </Panel>
    </div>
  );
}

function AgentToolForm({
  draft,
  workspace,
  onChange,
  onCancel,
  onSave
}: {
  draft: AgentToolDraft;
  workspace: Workspace;
  onChange: (draft: AgentToolDraft) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const [section, setSection] = useState("基础信息");
  const useCasesByDomain = useMemo(() => groupByDomain(workspace.toolUseCases), [workspace.toolUseCases]);
  const providerModels = workspace.modelAssets.filter((model) => !draft.selectedApiProviderId || model.apiProviderId === draft.selectedApiProviderId);

  function set<K extends keyof AgentToolDraft>(key: K, value: AgentToolDraft[K]) {
    onChange({ ...draft, [key]: value });
  }

  function applyPreset(name: string) {
    const preset = agentToolPresets.find((item) => item.name === name);
    if (!preset || preset.name === "自定义工具") {
      onChange({ ...draft, name: preset?.name === "自定义工具" ? "" : name, toolType: "custom" });
      return;
    }
    onChange({
      ...draft,
      name: preset.name,
      vendor: draft.vendor || preset.vendor,
      toolType: preset.toolType,
      officialUrl: draft.officialUrl || preset.officialUrl || ""
    });
  }

  function toggleUseCase(id: string) {
    const current = draft.useCaseIds ?? [];
    set("useCaseIds", current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  }

  return (
    <div className="space-y-5">
      <Panel
        title={draft.id ? "编辑智能体/工具" : "新增智能体/工具"}
        action={
          <div className="flex gap-2">
            <button onClick={onCancel} className="btn-secondary">取消</button>
            <button onClick={onSave} className="btn-primary">
              <CheckCircle2 className="h-4 w-4" />
              保存工具
            </button>
          </div>
        }
      >
        <div className="mb-4 rounded-xl border border-signal-blue/20 bg-signal-blue/10 p-4 text-sm leading-6 text-signal-blue">
          模型来源提示：该工具可以使用你已经购买的模型/API，也可以使用工具自带的付费模型或套餐。请选择真实的成本来源，方便后续统计总成本和使用效率。
        </div>
        <div className="flex flex-wrap gap-2">
          {["基础信息", "购买信息", "模型与成本", "使用领域", "使用评价", "安全与备注"].map((item) => (
            <button
              key={item}
              onClick={() => setSection(item)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm font-semibold transition",
                section === item
                  ? "border-ink-950 bg-ink-950 text-white dark:border-white dark:bg-white dark:text-ink-950"
                  : "border-[var(--line)] bg-[var(--panel-strong)] text-[var(--muted)] hover:border-signal-blue/40"
              )}
            >
              {item}
            </button>
          ))}
        </div>
      </Panel>

      {section === "基础信息" && (
        <Panel title="基础信息">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <SelectField label="预置工具候选" value={draft.name || "自定义工具"} options={agentToolPresets.map((item) => item.name)} onChange={applyPreset} />
            <TextField label="工具名称" value={draft.name} onChange={(value) => set("name", value)} placeholder="例如 Claude Code" />
            <SelectField label="工具类型" value={draft.toolType} options={agentToolTypes} labels={agentToolTypeLabels} onChange={(value) => set("toolType", value)} />
            <TextField label="厂商/提供方" value={draft.vendor} onChange={(value) => set("vendor", value)} />
            <TextField label="官网地址" value={draft.officialUrl} onChange={(value) => set("officialUrl", value)} />
            <TextField label="图标 URL" value={draft.logoUrl} onChange={(value) => set("logoUrl", value)} />
          </div>
          <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
            <TextareaField label="工具简介" value={draft.description} onChange={(value) => set("description", value)} />
            <TextListField label="标签" value={draft.tags} onChange={(value) => set("tags", value)} placeholder="Agent、编程、投研" />
          </div>
        </Panel>
      )}

      {section === "购买信息" && (
        <Panel title="购买信息">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SelectField label="购买状态" value={draft.purchaseStatus} options={purchaseStatuses} labels={purchaseStatusLabels} onChange={(value) => set("purchaseStatus", value)} />
            <SelectField label="套餐类型" value={draft.pricingType} options={pricingTypes} labels={pricingTypeLabels} onChange={(value) => set("pricingType", value)} />
            <NumberField label="价格" value={draft.priceAmount} onChange={(value) => set("priceAmount", value)} step={0.01} />
            <SelectField label="币种" value={draft.currency} options={currencies} onChange={(value) => set("currency", value)} />
            <SelectField label="计费周期" value={draft.billingCycle} options={agentBillingCycles} labels={agentBillingCycleLabels} onChange={(value) => set("billingCycle", value)} />
            <TextField label="购买日期" type="date" value={draft.purchaseDate} onChange={(value) => set("purchaseDate", value)} />
            <TextField label="到期日期" type="date" value={draft.expiryDate} onChange={(value) => set("expiryDate", value)} />
            <TextField label="支付方式" value={draft.paymentMethod} onChange={(value) => set("paymentMethod", value)} />
            <TextField label="登录邮箱/手机号/账号备注" value={draft.accountIdentifier} onChange={(value) => set("accountIdentifier", value)} />
            <ToggleField label="自动续费" checked={draft.autoRenew} onChange={(value) => set("autoRenew", value)} />
            <SelectField
              label="关联订阅记录"
              value={draft.linkedSubscriptionId || ""}
              options={["", ...workspace.subscriptions.map((item) => item.id)]}
              labels={{ "": "不关联", ...Object.fromEntries(workspace.subscriptions.map((item) => [item.id, item.platformName])) }}
              onChange={(value) => set("linkedSubscriptionId", value)}
            />
          </div>
        </Panel>
      )}

      {section === "模型与成本" && (
        <Panel title="模型与成本">
          <div className="mb-4 rounded-xl border border-signal-emerald/20 bg-signal-emerald/10 p-4 text-sm leading-6 text-signal-emerald">
            成本来源提示：如果工具调用的是你自己的 API Key，成本会归入 API 消耗；如果工具使用官方内置模型或会员套餐，成本会归入工具订阅成本。
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <SelectField label="模型来源" value={draft.modelSource} options={modelSources} labels={modelSourceLabels} onChange={(value) => set("modelSource", value)} />
            <SelectField label="成本来源" value={draft.costSource} options={costSources} labels={costSourceLabels} onChange={(value) => set("costSource", value)} />
            <NumberField label="月度成本估算" value={draft.monthlyCostEstimate} onChange={(value) => set("monthlyCostEstimate", value)} step={0.01} />
            <SelectField
              label="绑定 API 服务商"
              value={draft.selectedApiProviderId || ""}
              options={["", ...workspace.apiProviders.map((item) => item.id)]}
              labels={{ "": "暂不绑定", ...Object.fromEntries(workspace.apiProviders.map((item) => [item.id, item.name])) }}
              onChange={(value) => onChange({ ...draft, selectedApiProviderId: value, selectedModelId: "" })}
            />
            <SelectField
              label="绑定模型"
              value={draft.selectedModelId || ""}
              options={["", ...providerModels.map((item) => item.id)]}
              labels={{ "": "暂不绑定", ...Object.fromEntries(providerModels.map((item) => [item.id, item.name])) }}
              onChange={(value) => set("selectedModelId", value)}
            />
            <TextField label="工具自带模型名称" value={draft.builtinModelName} onChange={(value) => set("builtinModelName", value)} />
            <TextField label="工具自带模型价格说明" value={draft.builtinModelPrice} onChange={(value) => set("builtinModelPrice", value)} />
            <ToggleField label="支持外接 API Key" checked={draft.allowExternalApiKey} onChange={(value) => set("allowExternalApiKey", value)} />
            <ToggleField label="支持工具自带模型" checked={draft.allowBuiltinModel} onChange={(value) => set("allowBuiltinModel", value)} />
            <ToggleField label="支持本地模型" checked={draft.allowLocalModel} onChange={(value) => set("allowLocalModel", value)} />
            <ToggleField label="支持模型切换" checked={draft.allowModelSwitch} onChange={(value) => set("allowModelSwitch", value)} />
          </div>
        </Panel>
      )}

      {section === "使用领域" && (
        <Panel title="使用领域">
          <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
            <div className="space-y-4">
              <SelectField label="主领域" value={draft.primaryDomain || ""} options={["", ...Object.keys(useCasesByDomain)]} labels={{ "": "未标注" }} onChange={(value) => set("primaryDomain", value)} />
              <TextListField label="适合任务" value={draft.suitableTasks} onChange={(value) => set("suitableTasks", value)} placeholder="代码生成、文档总结" />
              <TextListField label="不适合任务" value={draft.unsuitableTasks} onChange={(value) => set("unsuitableTasks", value)} placeholder="高敏数据、复杂审批" />
            </div>
            <div className="space-y-4">
              {Object.entries(useCasesByDomain).map(([domain, cases]) => (
                <div key={domain} className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
                  <div className="mb-3 text-sm font-semibold">{domain}</div>
                  <div className="flex flex-wrap gap-2">
                    {cases.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleUseCase(item.id)}
                        className={cn(
                          "rounded-full border px-3 py-1.5 text-xs font-semibold transition",
                          draft.useCaseIds.includes(item.id)
                            ? "border-signal-blue bg-signal-blue text-white"
                            : "border-[var(--line)] bg-[var(--panel)] text-[var(--muted)] hover:border-signal-blue/40"
                        )}
                      >
                        {item.name}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      )}

      {section === "使用评价" && (
        <Panel title="使用评价">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <SelectField label="使用频率" value={draft.usageFrequency} options={agentUsageFrequencies} labels={agentUsageFrequencyLabels} onChange={(value) => set("usageFrequency", value)} />
            <NumberField label="月度使用次数" value={draft.monthlyUsageCount} onChange={(value) => set("monthlyUsageCount", value)} />
            <NumberField label="价值评分 1-10" value={draft.valueScore} min={1} max={10} onChange={(value) => set("valueScore", value)} />
            <NumberField label="效率评分 1-10" value={draft.efficiencyScore} min={1} max={10} onChange={(value) => set("efficiencyScore", value)} />
            <NumberField label="性价比评分 1-10" value={draft.costPerformanceScore} min={1} max={10} onChange={(value) => set("costPerformanceScore", value)} />
            <SelectField label="保留建议" value={draft.keepRecommendation} options={keepRecommendations} labels={keepRecommendationLabels} onChange={(value) => set("keepRecommendation", value)} />
            <MultiSelectField
              label="可替代工具"
              values={draft.replacementToolIds}
              options={workspace.agentTools.filter((tool) => tool.id !== draft.id).map((tool) => ({ value: tool.id, label: tool.name }))}
              onChange={(value) => set("replacementToolIds", value)}
            />
          </div>
        </Panel>
      )}

      {section === "安全与备注" && (
        <Panel title="安全与备注">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <SelectField label="部署方式" value={draft.deploymentType} options={deploymentTypes} labels={deploymentTypeLabels} onChange={(value) => set("deploymentType", value)} />
            <SelectField label="数据敏感等级" value={draft.dataSensitivityLevel} options={dataSensitivityLevels} labels={dataSensitivityLevelLabels} onChange={(value) => set("dataSensitivityLevel", value)} />
            <SelectField label="是否可商用" value={draft.commercialUseAllowed} options={commercialUseAllowedValues} labels={commercialUseAllowedLabels} onChange={(value) => set("commercialUseAllowed", value)} />
          </div>
          <div className="mt-4">
            <TextareaField label="备注" value={draft.notes} onChange={(value) => set("notes", value)} />
          </div>
        </Panel>
      )}
    </div>
  );
}

function ModelBindingView({ workspace, onEdit }: { workspace: Workspace; onEdit: (tool: AgentTool) => void }) {
  const unbound = workspace.agentTools.filter((tool) => tool.costSource === "user_api_key" && !tool.selectedModelId);
  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-3">
        <MetricCard title="API 服务商" value={`${workspace.apiProviders.length} 个`} icon={Database} tone="blue" />
        <MetricCard title="模型资产" value={`${workspace.modelAssets.length} 个`} icon={Network} tone="emerald" />
        <MetricCard title="待补绑定" value={`${unbound.length} 个`} icon={AlertTriangle} tone="amber" />
      </section>
      <Panel title="API 服务商与模型候选">
        <div className="grid gap-4 lg:grid-cols-2">
          {workspace.apiProviders.map((provider) => {
            const models = workspace.modelAssets.filter((model) => model.apiProviderId === provider.id);
            return (
              <div key={provider.id} className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold">{provider.name}</div>
                    <div className="mt-1 text-xs text-[var(--muted)]">{provider.accountIdentifier || "账号未填写"} · {provider.billingType || "计费方式未填写"}</div>
                  </div>
                  <Badge tone="blue">{provider.purchaseStatus}</Badge>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {models.map((model) => (
                    <span key={model.id} className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold dark:bg-ink-900">
                      {model.name}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
      <Panel title="需要补充模型绑定的工具">
        <div className="space-y-3">
          {unbound.map((tool) => (
            <button key={tool.id} onClick={() => onEdit(tool)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4 text-left">
              <span>
                <span className="block font-semibold">{tool.name}</span>
                <span className="mt-1 block text-xs text-[var(--muted)]">成本来源为用户 API Key，但未绑定 API 服务商或模型。</span>
              </span>
              <ChevronRight className="h-4 w-4 shrink-0 text-[var(--muted)]" />
            </button>
          ))}
          {!unbound.length && <EmptyState text="当前没有待补充模型绑定的工具。" />}
        </div>
      </Panel>
    </div>
  );
}

function UseCaseLibraryView({ useCases }: { useCases: ToolUseCase[] }) {
  const groups = groupByDomain(useCases);
  return (
    <div className="space-y-5">
      <Panel title="使用场景库">
        <div className="grid gap-4 lg:grid-cols-2">
          {Object.entries(groups).map(([domain, cases]) => (
            <div key={domain} className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
              <div className="font-semibold">{domain}</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {cases.map((item) => (
                  <span key={item.id} className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold dark:bg-ink-900">
                    {item.name}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function AgentToolAnalysisView({
  workspace,
  insights,
  onEdit
}: {
  workspace: Workspace;
  insights: ReturnType<typeof buildAgentToolInsights> | null;
  onEdit: (tool: AgentTool) => void;
}) {
  const duplicateCandidates = useMemo(() => buildDuplicateCandidates(workspace.agentTools), [workspace.agentTools]);
  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="本月智能体/工具总成本" value={formatMoney(insights?.totalMonthlyCost ?? 0)} icon={CircleDollarSign} tone="blue" />
        <MetricCard title="低频高成本" value={`${insights?.lowFrequencyHighCost.length ?? 0} 个`} icon={AlertTriangle} tone="rose" />
        <MetricCard title="重复功能提醒" value={`${duplicateCandidates.length} 组`} icon={Boxes} tone="amber" />
        <MetricCard title="智能建议" value={`${insights?.suggestions.length ?? 0} 条`} icon={Wand2} tone="emerald" />
      </section>
      <section className="grid gap-5 xl:grid-cols-3">
        <BreakdownPanel title="按工具类型统计成本" items={insights?.costByType ?? []} />
        <BreakdownPanel title="按使用领域统计成本" items={insights?.costByDomain ?? []} />
        <BreakdownPanel title="按成本来源统计" items={insights?.costBySource ?? []} />
      </section>
      <section className="grid gap-5 xl:grid-cols-2">
        <Panel title="低频高成本工具排行">
          <div className="space-y-3">
            {insights?.lowFrequencyHighCost.map(({ tool, monthlyCost }) => (
              <button key={tool.id} onClick={() => onEdit(tool)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4 text-left">
                <span className="min-w-0">
                  <span className="block truncate font-semibold">{tool.name}</span>
                  <span className="mt-1 block text-xs text-[var(--muted)]">{agentUsageFrequencyLabels[tool.usageFrequency]} · {keepRecommendationLabels[inferAgentRecommendation(tool, monthlyCost)]}</span>
                </span>
                <span className="shrink-0 font-semibold">{formatMoney(monthlyCost)}</span>
              </button>
            ))}
            {!insights?.lowFrequencyHighCost.length && <EmptyState text="暂无低频高成本工具。" />}
          </div>
        </Panel>
        <Panel title="规则建议">
          <div className="space-y-3">
            {insights?.suggestions.map((item) => (
              <div key={item} className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4 text-sm leading-6">
                {item}
              </div>
            ))}
            {!insights?.suggestions.length && <EmptyState text="暂无需要处理的建议。" />}
          </div>
        </Panel>
      </section>
      <Panel title="重复功能工具提醒">
        <div className="grid gap-3 lg:grid-cols-2">
          {duplicateCandidates.map((group) => (
            <div key={group.key} className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
              <div className="text-sm font-semibold">{group.label}</div>
              <div className="mt-2 text-xs text-[var(--muted)]">使用场景重叠，建议比较成本与使用频率。</div>
              <div className="mt-3 flex flex-wrap gap-2">
                {group.tools.map((tool) => <Badge key={tool.id} tone="muted">{tool.name}</Badge>)}
              </div>
            </div>
          ))}
          {!duplicateCandidates.length && <EmptyState text="暂未发现明显重复工具。" />}
        </div>
      </Panel>
    </div>
  );
}

export function AgentToolDetailClient({ id }: { id: string }) {
  const [data, setData] = useState<(Workspace & { agentTool: AgentTool }) | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    requestJson<Workspace & { agentTool: AgentTool }>(`/api/agent-tools/${id}`)
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : "加载失败。"));
  }, [id]);

  if (error) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <Panel title="工具详情">
          <div className="text-sm text-signal-rose">{error}</div>
          <Link href="/ai-tools/agents" className="btn-secondary mt-4">返回列表</Link>
        </Panel>
      </main>
    );
  }

  if (!data) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-6 py-5 shadow-soft">
          <div className="flex items-center gap-3 text-sm text-[var(--muted)]">
            <Sparkles className="h-5 w-5 animate-pulse text-signal-blue" />
            正在加载工具详情
          </div>
        </div>
      </main>
    );
  }

  const tool = data.agentTool;
  const cost = monthlyCostForAgentTool(tool, data.settings, data.subscriptions);
  const useCaseMap = new Map(data.toolUseCases.map((item) => [item.id, item]));
  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="grid-paper pointer-events-none absolute inset-0" />
      <div className="relative mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <Link href="/ai-tools/agents" className="inline-flex items-center gap-2 text-sm font-semibold text-signal-blue">
              <ArrowLeft className="h-4 w-4" />
              返回智能体与工具
            </Link>
            <h1 className="mt-2 text-3xl font-semibold">{tool.name}</h1>
            <div className="mt-2 text-sm text-[var(--muted)]">{agentToolTypeLabels[tool.toolType]} · {tool.vendor || "未填写厂商"}</div>
          </div>
          <Link href={`/ai-tools/agents?edit=${tool.id}`} className="btn-primary">编辑工具</Link>
        </div>

        <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <MetricCard title="月度成本" value={formatMoney(cost)} icon={CircleDollarSign} tone="blue" />
          <MetricCard title="价值评分" value={`${tool.valueScore}/10`} icon={Gauge} tone="emerald" />
          <MetricCard title="使用频率" value={agentUsageFrequencyLabels[tool.usageFrequency]} icon={BarChart3} tone="violet" />
          <MetricCard title="保留建议" value={keepRecommendationLabels[inferAgentRecommendation(tool, cost)]} icon={CheckCircle2} tone="amber" />
          <MetricCard title="到期时间" value={tool.expiryDate || "未设置"} icon={AlertTriangle} tone="rose" />
        </section>

        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <Panel title="基础信息">
            <DetailGrid rows={[
              ["名称", tool.name],
              ["类型", agentToolTypeLabels[tool.toolType]],
              ["厂商", tool.vendor || "-"],
              ["官网", tool.officialUrl || "-"],
              ["购买状态", purchaseStatusLabels[tool.purchaseStatus]],
              ["账号", tool.accountIdentifier || "-"],
              ["备注", tool.notes || "-"]
            ]} />
          </Panel>
          <Panel title="成本信息">
            <DetailGrid rows={[
              ["套餐类型", pricingTypeLabels[tool.pricingType]],
              ["价格", `${tool.priceAmount} ${tool.currency}`],
              ["到期时间", tool.expiryDate || "-"],
              ["自动续费", tool.autoRenew ? "是" : "否"],
              ["成本来源", costSourceLabels[tool.costSource]],
              ["月度成本估算", formatMoney(cost)]
            ]} />
          </Panel>
          <Panel title="模型信息">
            <DetailGrid rows={[
              ["模型来源", modelSourceLabels[tool.modelSource]],
              ["绑定模型", modelName(tool, data) || "-"],
              ["自带模型", tool.builtinModelName || "-"],
              ["外接 API Key", tool.allowExternalApiKey ? "支持" : "不支持"],
              ["切换模型", tool.allowModelSwitch ? "支持" : "不支持"]
            ]} />
          </Panel>
          <Panel title="使用范围">
            <DetailGrid rows={[
              ["主领域", tool.primaryDomain || "-"],
              ["使用场景", tool.useCaseIds.map((id) => useCaseMap.get(id)?.name ?? id).join("、") || "-"],
              ["适合任务", tool.suitableTasks.join("、") || "-"],
              ["不适合任务", tool.unsuitableTasks.join("、") || "-"]
            ]} />
          </Panel>
          <Panel title="使用评价">
            <DetailGrid rows={[
              ["使用频率", agentUsageFrequencyLabels[tool.usageFrequency]],
              ["价值评分", `${tool.valueScore}/10`],
              ["效率评分", `${tool.efficiencyScore}/10`],
              ["性价比评分", `${tool.costPerformanceScore}/10`],
              ["是否建议保留", keepRecommendationLabels[inferAgentRecommendation(tool, cost)]],
              ["替代工具", replacementNames(tool, data.agentTools)]
            ]} />
          </Panel>
          <Panel title="安全与部署">
            <DetailGrid rows={[
              ["部署方式", deploymentTypeLabels[tool.deploymentType]],
              ["数据敏感等级", dataSensitivityLevelLabels[tool.dataSensitivityLevel]],
              ["是否可商用", commercialUseAllowedLabels[tool.commercialUseAllowed]],
              ["风险备注", tool.notes || "-"]
            ]} />
          </Panel>
        </div>
      </div>
    </main>
  );
}

function AssetSidebar({ active, onTab }: { active: Tab; onTab: (tab: Tab) => void }) {
  return (
    <aside className="hidden w-72 shrink-0 border-r border-[var(--line)] bg-[var(--panel)] px-5 py-5 backdrop-blur-xl lg:block">
      <Link href="/" className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-950 text-white shadow-glow dark:bg-white dark:text-ink-950">
          <Gauge className="h-5 w-5" />
        </div>
        <div>
          <div className="text-base font-semibold">AI 成本管家</div>
          <div className="text-xs text-[var(--muted)]">Subscription Cost OS</div>
        </div>
      </Link>
      <nav className="mt-8 space-y-2">
        <Link href="/" className="flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold text-[var(--muted)] hover:bg-ink-100 dark:hover:bg-ink-900">
          <LayoutDashboard className="h-4 w-4" />
          工作台
        </Link>
      </nav>
      <div className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--panel-strong)] p-3">
        <div className="mb-2 px-2 text-xs font-semibold text-[var(--muted)]">AI 工具资产</div>
        <a href="/" className="flex h-10 items-center gap-3 rounded-xl px-2 text-sm font-semibold text-[var(--muted)] hover:bg-ink-100 dark:hover:bg-ink-900">
          <KeyRound className="h-4 w-4" />
          API 管理
        </a>
        <SideTab active={active === "agents"} icon={Bot} label="智能体与工具" onClick={() => onTab("agents")} />
        <SideTab active={active === "models"} icon={Network} label="模型绑定" onClick={() => onTab("models")} />
        <SideTab active={active === "use-cases"} icon={ListFilter} label="使用场景库" onClick={() => onTab("use-cases")} />
        <SideTab active={active === "analysis"} icon={BarChart3} label="工具成本分析" onClick={() => onTab("analysis")} />
      </div>
    </aside>
  );
}

function SideTab({ active, icon: Icon, label, onClick }: { active: boolean; icon: typeof Bot; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex h-10 w-full items-center gap-3 rounded-xl px-2 text-sm font-semibold transition",
        active ? "bg-ink-950 text-white shadow-glow dark:bg-white dark:text-ink-950" : "text-[var(--muted)] hover:bg-ink-100 dark:hover:bg-ink-900"
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function TabButton({ active, icon: Icon, label, onClick }: { active: boolean; icon: typeof Bot; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex h-10 items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition",
        active ? "border-ink-950 bg-ink-950 text-white dark:border-white dark:bg-white dark:text-ink-950" : "border-[var(--line)] bg-[var(--panel-strong)] text-[var(--muted)]"
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function Panel({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 shadow-soft backdrop-blur-xl sm:p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function MetricCard({ title, value, icon: Icon, tone }: { title: string; value: string; icon: typeof Gauge; tone: "blue" | "emerald" | "amber" | "rose" | "violet" }) {
  const colors = {
    blue: "bg-signal-blue/12 text-signal-blue",
    emerald: "bg-signal-emerald/12 text-signal-emerald",
    amber: "bg-signal-amber/12 text-signal-amber",
    rose: "bg-signal-rose/12 text-signal-rose",
    violet: "bg-signal-violet/12 text-signal-violet"
  };
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-4 shadow-soft backdrop-blur-xl">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0 text-sm text-[var(--muted)]">{title}</div>
        <div className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", colors[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-4 truncate text-2xl font-semibold">{value}</div>
    </div>
  );
}

function TextField({ label, value, onChange, placeholder, type = "text" }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; type?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold">{label}</span>
      <input type={type} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} className="field" />
    </label>
  );
}

function TextareaField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold">{label}</span>
      <textarea value={value} onChange={(event) => onChange(event.target.value)} rows={4} className="field min-h-28 resize-y py-3" />
    </label>
  );
}

function NumberField({ label, value, onChange, min, max, step = 1 }: { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold">{label}</span>
      <input type="number" value={Number.isFinite(value) ? String(value) : ""} min={min} max={max} step={step} onChange={(event) => onChange(event.target.value === "" ? 0 : Number(event.target.value))} className="field" />
    </label>
  );
}

function SelectField<T extends string>({
  label,
  value,
  options,
  labels,
  onChange
}: {
  label: string;
  value: T;
  options: readonly T[];
  labels?: Partial<Record<T, string>>;
  onChange: (value: T) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as T)} className="field">
        {options.map((item) => (
          <option key={item} value={item}>{labels?.[item] ?? item}</option>
        ))}
      </select>
    </label>
  );
}

function ToggleField({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex h-11 items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] px-3 text-sm font-semibold">
      <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} />
      {label}
    </label>
  );
}

function TextListField({ label, value, onChange, placeholder }: { label: string; value: string[]; onChange: (value: string[]) => void; placeholder?: string }) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold">{label}</span>
      <textarea
        value={value.join("\n")}
        onChange={(event) => onChange(event.target.value.split(/[\n,，]/).map((item) => item.trim()).filter(Boolean))}
        rows={4}
        placeholder={placeholder}
        className="field min-h-28 resize-y py-3"
      />
    </label>
  );
}

function MultiSelectField({ label, values, options, onChange }: { label: string; values: string[]; options: Array<{ value: string; label: string }>; onChange: (value: string[]) => void }) {
  return (
    <div>
      <div className="mb-2 text-sm font-semibold">{label}</div>
      <div className="max-h-40 overflow-auto rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-2">
        {options.map((item) => (
          <button
            key={item.value}
            type="button"
            onClick={() => onChange(values.includes(item.value) ? values.filter((value) => value !== item.value) : [...values, item.value])}
            className={cn(
              "mb-2 mr-2 rounded-full border px-3 py-1.5 text-xs font-semibold",
              values.includes(item.value) ? "border-signal-blue bg-signal-blue text-white" : "border-[var(--line)] text-[var(--muted)]"
            )}
          >
            {item.label}
          </button>
        ))}
        {!options.length && <div className="px-2 py-3 text-sm text-[var(--muted)]">暂无可选工具</div>}
      </div>
    </div>
  );
}

function Badge({ children, tone = "muted" }: { children: React.ReactNode; tone?: "blue" | "emerald" | "amber" | "rose" | "muted" }) {
  const tones = {
    blue: "bg-signal-blue/10 text-signal-blue",
    emerald: "bg-signal-emerald/10 text-signal-emerald",
    amber: "bg-signal-amber/10 text-signal-amber",
    rose: "bg-signal-rose/10 text-signal-rose",
    muted: "bg-ink-100 text-[var(--muted)] dark:bg-ink-900"
  };
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", tones[tone])}>{children}</span>;
}

function BreakdownPanel({ title, items }: { title: string; items: Array<{ label: string; value: number }> }) {
  const max = Math.max(...items.map((item) => item.value), 1);
  return (
    <Panel title={title}>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.label}>
            <div className="mb-1 flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-semibold">{item.label}</span>
              <span className="shrink-0 text-[var(--muted)]">{formatMoney(item.value)}</span>
            </div>
            <div className="h-2 rounded-full bg-ink-100 dark:bg-ink-900">
              <div className="h-full rounded-full bg-signal-blue" style={{ width: `${Math.max((item.value / max) * 100, 5)}%` }} />
            </div>
          </div>
        ))}
        {!items.length && <EmptyState text="暂无数据" />}
      </div>
    </Panel>
  );
}

function DetailGrid({ rows }: { rows: Array<[string, string]> }) {
  return (
    <div className="space-y-3">
      {rows.map(([label, value]) => (
        <div key={label} className="flex items-start justify-between gap-4 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] px-4 py-3 text-sm">
          <span className="shrink-0 text-[var(--muted)]">{label}</span>
          {value.startsWith("http") ? (
            <a href={value} target="_blank" rel="noreferrer" className="min-w-0 break-words text-right font-semibold text-signal-blue">{value}</a>
          ) : (
            <span className="min-w-0 break-words text-right font-semibold">{value}</span>
          )}
        </div>
      ))}
    </div>
  );
}

function EmptyState({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--panel-strong)] p-6 text-center text-sm text-[var(--muted)]">{text}</div>;
}

function groupByDomain(useCases: ToolUseCase[]) {
  return useCases.reduce<Record<string, ToolUseCase[]>>((acc, item) => {
    acc[item.domain] ??= [];
    acc[item.domain].push(item);
    return acc;
  }, {});
}

function modelName(tool: AgentTool, workspace: Pick<Workspace, "apiProviders" | "modelAssets">) {
  const model = workspace.modelAssets.find((item) => item.id === tool.selectedModelId);
  const provider = workspace.apiProviders.find((item) => item.id === tool.selectedApiProviderId);
  if (model && provider) return `${provider.name} · ${model.name}`;
  if (model) return model.name;
  if (provider) return provider.name;
  return tool.builtinModelName;
}

function replacementNames(tool: AgentTool, tools: AgentTool[]) {
  const names = tool.replacementToolIds.map((id) => tools.find((item) => item.id === id)?.name ?? id).filter(Boolean);
  return names.length ? names.join("、") : "-";
}

function statusTone(status: AgentTool["purchaseStatus"]) {
  if (status === "purchased" || status === "free") return "emerald";
  if (status === "trialing") return "amber";
  if (status === "expired" || status === "canceled") return "rose";
  return "muted";
}

function buildDuplicateCandidates(tools: AgentTool[]) {
  const groups = new Map<string, AgentTool[]>();
  tools.forEach((tool) => {
    if (!tool.useCaseIds.length) return;
    const key = tool.useCaseIds.slice().sort().join("|");
    if (!key) return;
    const group = groups.get(key) ?? [];
    group.push(tool);
    groups.set(key, group);
  });
  return [...groups.entries()]
    .filter(([, items]) => items.length > 1)
    .map(([key, items]) => ({
      key,
      label: items[0]?.primaryDomain || "场景重叠",
      tools: items
    }));
}
