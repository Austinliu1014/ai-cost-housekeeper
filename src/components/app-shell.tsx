"use client";

import {
  AlertTriangle,
  ArrowDownUp,
  BarChart3,
  Bell,
  Bot,
  Boxes,
  CalendarClock,
  CheckCircle2,
  ChevronRight,
  CircleDollarSign,
  Database,
  Download,
  FileSpreadsheet,
  Gauge,
  Heart,
  KeyRound,
  LayoutDashboard,
  ListFilter,
  LogOut,
  Moon,
  Network,
  PanelLeft,
  Plus,
  Search,
  Settings,
  Sparkles,
  Sun,
  Upload,
  WalletCards,
  X
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  annualCostForItem,
  applicationDirectionBreakdown,
  buildMonthlyReport,
  dashboardStats,
  expenseByCurrency,
  expenseByType,
  isBalanceWarning,
  isIdle,
  isUpcoming,
  lowUsageHighCost,
  monthlyEquivalent,
  platformRanking,
  totalCostForItem,
  usagePlatformBreakdown
} from "@/lib/calculations";
import { csvHeaders } from "@/lib/csv";
import { defaultSettings } from "@/lib/defaults";
import { buildReminders } from "@/lib/reminders";
import { MembershipCenter } from "@/components/membership-center";
import {
  billingModes,
  currencies,
  paymentMethods,
  platformTypes,
  subscriptionStatuses,
  subscriptionTypes,
  usageFrequencies,
  useCases,
  type AISubscription,
  type AppSettings,
  type CostReminder,
  type Plan,
  type SubscriptionInput,
  type User,
  type UserSubscription,
  type Wish
} from "@/lib/types";
import {
  companiesForPlatformType,
  companyMatchesPlatformType,
  findCompany,
  planCatalog,
  usagePlatformCatalog
} from "@/lib/catalog";
import { cn } from "@/lib/utils";

type View =
  | "dashboard"
  | "subscriptions"
  | "form"
  | "detail"
  | "reports"
  | "reminders"
  | "wishes"
  | "membership"
  | "settings";
type Draft = SubscriptionInput & Partial<Pick<AISubscription, "id">>;
type AccountState = {
  deployMode: "local" | "saas";
  plan: Plan;
  userSubscription: UserSubscription;
  entitlements: Plan;
};

const navItems = [
  { id: "dashboard", label: "看板", icon: LayoutDashboard },
  { id: "subscriptions", label: "订阅", icon: WalletCards },
  { id: "reports", label: "报告", icon: FileSpreadsheet },
  { id: "reminders", label: "提醒", icon: Bell },
  { id: "wishes", label: "许愿池", icon: Heart },
  { id: "membership", label: "会员", icon: CircleDollarSign },
  { id: "settings", label: "设置", icon: Settings }
] as const;

const emptyDraft: Draft = {
  platformName: "",
  platformType: "通用大模型",
  website: "",
  accountIdentifier: "",
  planName: "",
  subscriptionType: "月付",
  billingMode: "一次性付费",
  amount: 0,
  currency: "CNY",
  paymentMethod: "支付宝",
  purchaseDate: new Date().toISOString().slice(0, 10),
  expiryDate: "",
  autoRenew: true,
  status: "在用",
  usageFrequency: "中",
  notes: "",
  cancelUrl: "",
  invoiceFileName: "",
  monthlyTokens: 0,
  inputTokens: 0,
  outputTokens: 0,
  monthlyApiCost: 0,
  currentBalance: 0,
  resetDate: "",
  commonModels: "",
  usagePlatforms: [],
  primaryUseCases: ["写作"],
  valueScore: 70,
  keepRecommendation: "建议观察",
  reminderDays: [7, 3, 0],
  lowBalanceThreshold: 0,
  teamDepartment: "个人",
  ownerMember: "主账号",
  bills: [],
  usageLogs: []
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

function normalizeDraft(draft: Draft): SubscriptionInput {
  const billingMode = draft.billingMode ?? "一次性付费";
  return {
    ...draft,
    billingMode,
    autoRenew: billingMode !== "一次性付费",
    amount: Number(draft.amount || 0),
    monthlyTokens: Number(draft.monthlyTokens || 0),
    inputTokens: Number(draft.inputTokens || 0),
    outputTokens: Number(draft.outputTokens || 0),
    monthlyApiCost: Number(draft.monthlyApiCost || 0),
    currentBalance: Number(draft.currentBalance || 0),
    valueScore: Number(draft.valueScore || 0),
    lowBalanceThreshold: Number(draft.lowBalanceThreshold || 0),
    reminderDays: draft.reminderDays?.length ? draft.reminderDays : [7, 3, 0],
    usagePlatforms: draft.usagePlatforms?.length ? draft.usagePlatforms : [],
    primaryUseCases: draft.primaryUseCases?.length ? draft.primaryUseCases : []
  };
}

export function AppShell() {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [settings, setSettings] = useState<AppSettings>(defaultSettings);
  const [account, setAccount] = useState<AccountState | null>(null);
  const [items, setItems] = useState<AISubscription[]>([]);
  const [wishes, setWishes] = useState<Wish[]>([]);
  const [view, setView] = useState<View>("dashboard");
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [theme, setTheme] = useState<"light" | "dark">("light");

  const selected = items.find((item) => item.id === selectedId) ?? null;
  const reminders = useMemo(() => buildReminders(items, settings), [items, settings]);
  const visibleNavItems = useMemo(
    () => navItems.filter((item) => account?.deployMode !== "local" || item.id !== "membership"),
    [account?.deployMode]
  );

  async function refresh() {
    const [data, wishData] = await Promise.all([
      requestJson<{ subscriptions: AISubscription[]; settings: AppSettings }>("/api/subscriptions"),
      requestJson<{ wishes: Wish[] }>("/api/wishes")
    ]);
    setItems(data.subscriptions);
    setSettings(data.settings);
    setWishes(wishData.wishes);
  }

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("ai-cost-theme") as "light" | "dark" | null;
    const nextTheme = savedTheme ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");

    requestJson<{ user: User | null; settings: AppSettings | null; account: AccountState | null }>("/api/auth/session")
      .then(async (session) => {
        setUser(session.user);
        if (session.settings) setSettings(session.settings);
        if (session.account) setAccount(session.account);
        if (session.user) await refresh();
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (account?.deployMode === "local" && view === "membership") setView("dashboard");
  }, [account?.deployMode, view]);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    window.localStorage.setItem("ai-cost-theme", nextTheme);
    document.documentElement.classList.toggle("dark", nextTheme === "dark");
  }

  async function handleAuth(nextUser: User) {
    setUser(nextUser);
    await refresh();
    const session = await requestJson<{ account: AccountState | null }>("/api/auth/session");
    setAccount(session.account);
    setView("dashboard");
  }

  async function handleLogout() {
    await requestJson("/api/auth/logout", { method: "POST", body: "{}" });
    setUser(null);
    setItems([]);
    setWishes([]);
    setNotice("已退出登录。");
  }

  async function saveSubscription() {
    if (!draft.platformName?.trim()) {
      setNotice("请先填写平台名称。");
      return;
    }

    const payload = normalizeDraft(draft);
    if (draft.id) {
      await requestJson(`/api/subscriptions/${draft.id}`, {
        method: "PATCH",
        body: JSON.stringify(payload)
      });
      setNotice("订阅已更新。");
    } else {
      try {
        await requestJson("/api/subscriptions", {
          method: "POST",
          body: JSON.stringify(payload)
        });
      } catch (error) {
        if (error instanceof Error && error.message === "FREE_TOOL_LIMIT_REACHED") {
          setNotice("你的 AI 工具已经超过免费版上限，升级 Pro 后可无限管理。");
          setView("membership");
          return;
        }
        throw error;
      }
      setNotice("订阅已添加。");
    }

    await refresh();
    setDraft(emptyDraft);
    setView("subscriptions");
  }

  async function removeSubscription(id: string) {
    await requestJson(`/api/subscriptions/${id}`, { method: "DELETE" });
    await refresh();
    setSelectedId(null);
    setView("subscriptions");
    setNotice("订阅已删除。");
  }

  async function exportCsv() {
    const response = await fetch("/api/subscriptions/export");
    if (response.status === 402) {
      setNotice("免费版暂不支持导出，升级 Pro 后可解锁数据导出。");
      setView("membership");
      return;
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ai-cost-subscriptions.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function downloadTemplate() {
    const response = await fetch("/api/subscriptions/template");
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "ai-cost-import-template.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  async function importCsv(file: File) {
    const csv = await file.text();
    const result = await requestJson<{ count: number }>("/api/subscriptions/import", {
      method: "POST",
      body: JSON.stringify({ csv })
    });
    await refresh();
    setNotice(`已导入 ${result.count} 条记录。`);
  }

  async function saveSettings(nextSettings: AppSettings) {
    const response = await requestJson<{ settings: AppSettings }>("/api/subscriptions", {
      method: "POST",
      body: JSON.stringify({ settings: nextSettings })
    });
    setSettings(response.settings);
    setNotice("设置已保存。");
  }

  async function addWish(title: string, description: string) {
    await requestJson("/api/wishes", {
      method: "POST",
      body: JSON.stringify({ title, description })
    });
    const data = await requestJson<{ wishes: Wish[] }>("/api/wishes");
    setWishes(data.wishes);
    setNotice("愿望已加入许愿池。");
  }

  async function likeWish(id: string) {
    await requestJson(`/api/wishes/${id}/like`, { method: "POST", body: "{}" });
    const data = await requestJson<{ wishes: Wish[] }>("/api/wishes");
    setWishes(data.wishes);
  }

  function newSubscription() {
    setDraft({ ...emptyDraft });
    setSelectedId(null);
    setView("form");
  }

  function editSubscription(item: AISubscription) {
    setDraft({ ...item });
    setSelectedId(item.id);
    setView("form");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6">
        <div className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] px-6 py-5 shadow-soft">
          <div className="flex items-center gap-3 text-sm text-[var(--muted)]">
            <Sparkles className="h-5 w-5 animate-pulse text-signal-blue" />
            正在加载 AI 成本管家
          </div>
        </div>
      </main>
    );
  }

  if (!user) {
    return <LoginScreen onAuthed={handleAuth} theme={theme} onToggleTheme={toggleTheme} />;
  }

  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="grid-paper pointer-events-none absolute inset-0" />
      <div className="relative flex min-h-screen">
        <aside className="hidden w-72 shrink-0 border-r border-[var(--line)] bg-[var(--panel)] px-5 py-5 backdrop-blur-xl lg:block">
          <BrandBlock />
          <nav className="mt-8 space-y-2">
            {visibleNavItems.map((item) => (
              <NavButton
                key={item.id}
                active={view === item.id}
                icon={item.icon}
                label={item.label}
                onClick={() => setView(item.id)}
              />
            ))}
          </nav>
          <div className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--panel-strong)] p-3">
            <div className="mb-2 px-2 text-xs font-semibold text-[var(--muted)]">AI 工具资产</div>
            <button
              onClick={() => setView("subscriptions")}
              className="flex h-10 w-full items-center gap-3 rounded-xl px-2 text-sm font-semibold text-[var(--muted)] transition hover:bg-ink-100 dark:hover:bg-ink-900"
            >
              <KeyRound className="h-4 w-4" />
              API 管理
            </button>
            <a
              href="/ai-tools/agents"
              className="flex h-10 w-full items-center gap-3 rounded-xl px-2 text-sm font-semibold text-[var(--muted)] transition hover:bg-ink-100 dark:hover:bg-ink-900"
            >
              <Bot className="h-4 w-4" />
              智能体与工具
            </a>
            <a
              href="/ai-tools/agents?tab=models"
              className="flex h-10 w-full items-center gap-3 rounded-xl px-2 text-sm font-semibold text-[var(--muted)] transition hover:bg-ink-100 dark:hover:bg-ink-900"
            >
              <Network className="h-4 w-4" />
              模型绑定
            </a>
            <a
              href="/ai-tools/agents?tab=use-cases"
              className="flex h-10 w-full items-center gap-3 rounded-xl px-2 text-sm font-semibold text-[var(--muted)] transition hover:bg-ink-100 dark:hover:bg-ink-900"
            >
              <Boxes className="h-4 w-4" />
              使用场景库
            </a>
            <a
              href="/ai-tools/agents?tab=analysis"
              className="flex h-10 w-full items-center gap-3 rounded-xl px-2 text-sm font-semibold text-[var(--muted)] transition hover:bg-ink-100 dark:hover:bg-ink-900"
            >
              <BarChart3 className="h-4 w-4" />
              工具成本分析
            </a>
          </div>
          <div className="mt-5 grid gap-2 text-sm font-semibold">
            {user.role && ["admin", "super_admin"].includes(user.role) && (
              <a href="/admin/orders" className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] px-3 py-2 text-[var(--muted)] hover:text-signal-blue">订单审核</a>
            )}
            {user.role && ["admin", "super_admin"].includes(user.role) && (
              <a href="/admin/leads" className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] px-3 py-2 text-[var(--muted)] hover:text-signal-blue">企业线索</a>
            )}
          </div>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--panel)] px-4 py-3 backdrop-blur-xl sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-ink-950 text-white lg:hidden">
                  <PanelLeft className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm text-[var(--muted)]">{user.name} · {user.plan}</div>
                  <h1 className="truncate text-lg font-semibold sm:text-xl">
                    {view === "dashboard" && "AI 成本管家"}
                    {view === "subscriptions" && "订阅台账"}
                    {view === "form" && (draft.id ? "编辑订阅" : "新增订阅")}
                    {view === "detail" && selected?.platformName}
                    {view === "reports" && "月度成本报告"}
                    {view === "reminders" && "提醒中心"}
                    {view === "wishes" && "许愿池"}
                    {view === "membership" && "会员中心"}
                    {view === "settings" && "系统设置"}
                  </h1>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <IconButton title="切换深色模式" onClick={toggleTheme}>
                  {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </IconButton>
                <IconButton title="退出登录" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                </IconButton>
                <button
                  onClick={newSubscription}
                  className="hidden h-10 items-center gap-2 rounded-xl bg-ink-950 px-4 text-sm font-semibold text-white shadow-glow transition hover:-translate-y-0.5 dark:bg-white dark:text-ink-950 sm:flex"
                >
                  <Plus className="h-4 w-4" />
                  新增
                </button>
              </div>
            </div>
            <nav className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:hidden">
              {visibleNavItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setView(item.id)}
                  className={cn(
                    "flex h-10 items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition",
                    view === item.id
                      ? "border-ink-950 bg-ink-950 text-white dark:border-white dark:bg-white dark:text-ink-950"
                      : "border-[var(--line)] bg-[var(--panel-strong)] text-[var(--muted)]"
                  )}
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </button>
              ))}
            </nav>
            <div className="mt-3 grid grid-cols-2 gap-2 lg:hidden">
              <button
                onClick={() => setView("subscriptions")}
                className="flex h-10 items-center justify-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] text-xs font-semibold text-[var(--muted)]"
              >
                <KeyRound className="h-4 w-4" />
                API 管理
              </button>
              <a
                href="/ai-tools/agents"
                className="flex h-10 items-center justify-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] text-xs font-semibold text-[var(--muted)]"
              >
                <Bot className="h-4 w-4" />
                AI 工具资产
              </a>
            </div>
          </header>

          {notice && (
            <div className="mx-4 mt-4 flex items-center justify-between rounded-xl border border-signal-emerald/25 bg-signal-emerald/10 px-4 py-3 text-sm text-signal-emerald sm:mx-6">
              <span>{notice}</span>
              <button onClick={() => setNotice("")} aria-label="关闭提示">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <div className="flex-1 px-4 py-5 sm:px-6 lg:px-8">
            {view === "dashboard" && (
              <DashboardView
                items={items}
                settings={settings}
                reminders={reminders}
                account={account}
                onUpgrade={() => setView("membership")}
                onAdd={newSubscription}
                onOpen={(item) => {
                  setSelectedId(item.id);
                  setView("detail");
                }}
              />
            )}
            {view === "subscriptions" && (
              <SubscriptionsView
                items={items}
                settings={settings}
                onAdd={newSubscription}
                onEdit={editSubscription}
                onOpen={(item) => {
                  setSelectedId(item.id);
                  setView("detail");
                }}
                onDelete={removeSubscription}
                onImport={importCsv}
                onExport={exportCsv}
                onTemplate={downloadTemplate}
              />
            )}
            {view === "form" && (
              <SubscriptionForm
                draft={draft}
                onChange={setDraft}
                onCancel={() => setView("subscriptions")}
                onSave={saveSubscription}
              />
            )}
            {view === "detail" && selected && (
              <DetailView
                item={selected}
                settings={settings}
                onBack={() => setView("subscriptions")}
                onEdit={() => editSubscription(selected)}
                onDelete={() => removeSubscription(selected.id)}
              />
            )}
            {view === "reports" && <ReportsView items={items} settings={settings} account={account} onUpgrade={() => setView("membership")} />}
            {view === "reminders" && (
              <RemindersView
                reminders={reminders}
                onOpen={(subscriptionId) => {
                  setSelectedId(subscriptionId);
                  setView("detail");
                }}
              />
            )}
            {view === "wishes" && (
              <WishPoolView
                currentUser={user}
                wishes={wishes}
                onAdd={addWish}
                onLike={likeWish}
              />
            )}
            {view === "membership" && <MembershipCenter />}
            {view === "settings" && (
              <SettingsView settings={settings} onChange={setSettings} onSave={saveSettings} />
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function LoginScreen({
  onAuthed,
  theme,
  onToggleTheme
}: {
  onAuthed: (user: User) => void;
  theme: "light" | "dark";
  onToggleTheme: () => void;
}) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const googleLoginEnabled = process.env.NEXT_PUBLIC_GOOGLE_LOGIN_ENABLED === "true";
  const wechatLoginEnabled = process.env.NEXT_PUBLIC_WECHAT_LOGIN_ENABLED === "true";
  const demoLoginEnabled = process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true";

  async function submit(demo = false) {
    setBusy(true);
    setError("");
    try {
      const endpoint = mode === "register" && !demo ? "/api/auth/register" : "/api/auth/login";
      const data = await requestJson<{ user: User }>(endpoint, {
        method: "POST",
        body: JSON.stringify({ email, password, name, demo })
      });
      onAuthed(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "登录失败。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="relative grid min-h-screen overflow-hidden lg:grid-cols-[1.05fr_0.95fr]">
      <div className="grid-paper pointer-events-none absolute inset-0" />
      <section className="relative flex min-h-screen flex-col justify-between px-6 py-6 sm:px-10 lg:px-14">
        <BrandBlock />
        <div className="max-w-3xl py-12">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--panel)] px-3 py-1 text-xs font-semibold text-[var(--muted)] backdrop-blur">
            <Bot className="h-4 w-4 text-signal-blue" />
            AI 订阅 · API 余额 · Token 消耗 · 到期提醒
          </div>
          <h1 className="max-w-2xl text-4xl font-semibold leading-tight sm:text-6xl">
            把散落在各个平台的 AI 成本收回一张表。
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-[var(--muted)]">
            面向 AI 重度用户、创作者、独立开发者和团队部门，统一管理会员、API 充值、闲置浪费和续费风险。
          </p>
          <div className="mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">
            {[
              ["本月支出", "会员费与 API 分开核算"],
              ["到期提醒", "7 天、3 天、当天"],
              ["保留建议", "按使用频率和价值评分判断"]
            ].map(([title, desc]) => (
              <div key={title} className="rounded-xl border border-[var(--line)] bg-[var(--panel)] p-4 backdrop-blur">
                <div className="text-sm font-semibold">{title}</div>
                <div className="mt-1 text-xs leading-5 text-[var(--muted)]">{desc}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="text-xs text-[var(--muted)]">PostgreSQL/Supabase 接口已预留，第一版本地持久化可直接使用。</div>
      </section>

      <section className="relative flex items-center justify-center px-6 pb-10 lg:px-12">
        <div className="w-full max-w-md rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft backdrop-blur-xl sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-[var(--muted)]">{mode === "login" ? "邮箱登录" : "创建账号"}</div>
              <h2 className="mt-1 text-2xl font-semibold">进入工作台</h2>
            </div>
            <IconButton title="切换深色模式" onClick={onToggleTheme}>
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </IconButton>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-2 rounded-xl bg-ink-100 p-1 dark:bg-ink-900">
            <button
              onClick={() => setMode("login")}
              className={cn(
                "h-10 rounded-lg text-sm font-semibold",
                mode === "login" ? "bg-white text-ink-950 shadow-sm dark:bg-ink-700 dark:text-white" : "text-[var(--muted)]"
              )}
            >
              登录
            </button>
            <button
              onClick={() => setMode("register")}
              className={cn(
                "h-10 rounded-lg text-sm font-semibold",
                mode === "register" ? "bg-white text-ink-950 shadow-sm dark:bg-ink-700 dark:text-white" : "text-[var(--muted)]"
              )}
            >
              注册
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {mode === "register" && (
              <TextField label="姓名" value={name} onChange={setName} placeholder="你的名字或团队名" />
            )}
            <TextField label="邮箱" value={email} onChange={setEmail} placeholder="you@example.com" />
            <TextField
              label="密码"
              value={password}
              onChange={setPassword}
              placeholder="至少 6 位"
              type="password"
            />
            {error && <div className="rounded-xl bg-signal-rose/10 px-3 py-2 text-sm text-signal-rose">{error}</div>}
            <button
              disabled={busy}
              onClick={() => submit(false)}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-ink-950 text-sm font-semibold text-white shadow-glow transition hover:-translate-y-0.5 disabled:opacity-60 dark:bg-white dark:text-ink-950"
            >
              <KeyRound className="h-4 w-4" />
              {mode === "login" ? "登录" : "注册并登录"}
            </button>
            {demoLoginEnabled && (
              <button
                disabled={busy}
                onClick={() => submit(true)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] text-sm font-semibold transition hover:border-signal-blue/40"
              >
                <Sparkles className="h-4 w-4 text-signal-blue" />
                使用演示账号
              </button>
            )}
            {(googleLoginEnabled || wechatLoginEnabled) && (
              <div className="grid gap-2 sm:grid-cols-2">
                {googleLoginEnabled && (
                  <button className="h-10 rounded-xl border border-[var(--line)] text-xs font-semibold">
                    Google 登录
                  </button>
                )}
                {wechatLoginEnabled && (
                  <button className="h-10 rounded-xl border border-[var(--line)] text-xs font-semibold">
                    微信登录
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

function DashboardView({
  items,
  settings,
  reminders,
  account,
  onUpgrade,
  onAdd,
  onOpen
}: {
  items: AISubscription[];
  settings: AppSettings;
  reminders: CostReminder[];
  account: AccountState | null;
  onUpgrade: () => void;
  onAdd: () => void;
  onOpen: (item: AISubscription) => void;
}) {
  const stats = useMemo(() => dashboardStats(items, settings), [items, settings]);
  const ranking = platformRanking(items, settings).slice(0, 6);
  const upcoming = items.filter((item) => isUpcoming(item, 14)).slice(0, 6);
  const idle = items.filter(isIdle).slice(0, 6);
  const byType = expenseByType(items, settings).slice(0, 6);
  const maxType = Math.max(...byType.map((item) => item.value), 1);
  const currency = expenseByCurrency(items, settings);
  const directions = applicationDirectionBreakdown(items, settings).slice(0, 6);
  const directionMax = Math.max(...directions.map((item) => item.monthlyCost), 1);
  const allToolCosts = usagePlatformBreakdown(items, settings);
  const toolCosts = allToolCosts.filter((item) => item.label !== "未标注应用工具").slice(0, 6);
  const untaggedToolCost = allToolCosts.find((item) => item.label === "未标注应用工具");
  const usedTools = new Set(items.flatMap((item) => item.usagePlatforms ?? []));
  const missingTools = usagePlatformCatalog
    .filter((item) => item.name !== "其他" && !usedTools.has(item.name))
    .slice(0, 10);

  return (
    <div className="space-y-5">
      {account?.deployMode === "saas" && account.plan.code === "free" && (
        <section className="rounded-2xl border border-signal-blue/20 bg-signal-blue/10 p-4 shadow-soft">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <div className="font-semibold text-signal-blue">你当前是免费版，最多可管理 5 个 AI 工具。</div>
              <div className="mt-1 text-sm leading-6 text-[var(--muted)]">
                升级 Pro 后可解锁无限工具、成本报告和到期提醒。
              </div>
            </div>
            <button onClick={onUpgrade} className="btn-primary shrink-0">升级 Pro</button>
          </div>
        </section>
      )}
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        <MetricCard title="本月总支出" value={money(stats.monthSpend)} icon={CircleDollarSign} tone="blue" />
        <MetricCard title="年度预估成本" value={money(stats.yearSpend)} icon={Gauge} tone="emerald" />
        <MetricCard title="累计总成本" value={money(stats.totalSpend)} icon={Database} tone="violet" />
        <MetricCard title="下月预计扣费" value={money(stats.nextMonthProjected)} icon={CalendarClock} tone="amber" />
        <MetricCard title="即将到期" value={`${stats.upcomingCount} 个`} icon={Bell} tone="rose" />
        <MetricCard title="余额预警" value={`${stats.balanceWarningCount} 个`} icon={AlertTriangle} tone="violet" />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <Panel title="支出结构" action={<button onClick={onAdd} className="text-sm font-semibold text-signal-blue">新增订阅</button>}>
          <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr]">
            <div className="space-y-3">
              <SplitBar label="会员费用" value={stats.membershipCost} total={stats.monthSpend || 1} color="bg-signal-blue" />
              <SplitBar label="API 费用" value={stats.apiCost} total={stats.monthSpend || 1} color="bg-signal-emerald" />
              <div className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
                <div className="text-sm font-semibold">按币种统计</div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {Object.entries(currency).map(([label, value]) => (
                    <div key={label} className="rounded-lg bg-ink-100 px-3 py-2 text-sm dark:bg-ink-900">
                      <div className="text-xs text-[var(--muted)]">{label}</div>
                      <div className="font-semibold">{money(value)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="space-y-3">
              {byType.map((item) => (
                <div key={item.label}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <span>{item.label}</span>
                    <span className="font-semibold">{money(item.value)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-ink-100 dark:bg-ink-900">
                    <div
                      className="h-full rounded-full bg-signal-cyan"
                      style={{ width: `${Math.max((item.value / maxType) * 100, 5)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Panel>

        <Panel title="平台费用排行">
          <div className="space-y-3">
            {ranking.map((item, index) => (
              <button
                key={item.id}
                onClick={() => onOpen(item)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] px-3 py-3 text-left transition hover:border-signal-blue/40"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-100 text-sm font-semibold dark:bg-ink-900">
                    {index + 1}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold">{item.platformName}</div>
                    <div className="truncate text-xs text-[var(--muted)]">{item.platformType} · {item.usageFrequency}</div>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-semibold">{money(item.monthlyCostBase)}</div>
                  <div className="mt-1 text-xs text-[var(--muted)]">年度 {money(item.annualCostBase)}</div>
                </div>
              </button>
            ))}
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Panel title="应用方向成本">
          <div className="space-y-3">
            {directions.map((item) => (
              <div key={item.label}>
                <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                  <span className="min-w-0 truncate font-semibold">{item.label}</span>
                  <span className="shrink-0 text-[var(--muted)]">{money(item.monthlyCost)} / 月</span>
                </div>
                <div className="h-2 rounded-full bg-ink-100 dark:bg-ink-900">
                  <div
                    className="h-full rounded-full bg-signal-violet"
                    style={{ width: `${Math.max((item.monthlyCost / directionMax) * 100, 5)}%` }}
                  />
                </div>
                <div className="mt-1 text-xs text-[var(--muted)]">
                  {item.platformCount} 个平台 · 年度 {money(item.annualCost)}
                </div>
              </div>
            ))}
            {!directions.length && (
              <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--panel-strong)] p-6 text-center text-sm text-[var(--muted)]">
                还没有标注应用方向。
              </div>
            )}
          </div>
        </Panel>

        <Panel title="应用工具查漏补缺">
          <div className="space-y-4">
            <div>
              <div className="mb-2 text-xs font-semibold text-[var(--muted)]">已填报工具</div>
              <div className="flex flex-wrap gap-2">
                {toolCosts.map((item) => (
                  <span key={item.label} className="rounded-full bg-signal-blue/10 px-3 py-1 text-xs font-semibold text-signal-blue">
                    {item.label} · {money(item.monthlyCost)}
                  </span>
                ))}
                {!toolCosts.length && (
                  <span className="rounded-full bg-ink-100 px-3 py-1 text-xs font-semibold text-[var(--muted)] dark:bg-ink-900">
                    暂未填报
                  </span>
                )}
                {untaggedToolCost && untaggedToolCost.monthlyCost > 0 && (
                  <span className="rounded-full bg-signal-amber/10 px-3 py-1 text-xs font-semibold text-signal-amber">
                    未标注成本 {money(untaggedToolCost.monthlyCost)}
                  </span>
                )}
              </div>
            </div>
            <div>
              <div className="mb-2 text-xs font-semibold text-[var(--muted)]">建议核对是否遗漏</div>
              <div className="flex flex-wrap gap-2">
                {missingTools.map((item) => (
                  <span key={item.name} className="rounded-full border border-[var(--line)] bg-[var(--panel-strong)] px-3 py-1 text-xs font-semibold">
                    {item.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <Panel title="提醒中心">
          <div className="space-y-3">
            {reminders.slice(0, 5).map((reminder) => (
              <ReminderCard
                key={reminder.id}
                reminder={reminder}
                onOpen={() => {
                  const item = items.find((subscription) => subscription.id === reminder.subscriptionId);
                  if (item) onOpen(item);
                }}
              />
            ))}
            {!reminders.length && (
              <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--panel-strong)] p-6 text-center text-sm text-[var(--muted)]">
                暂无提醒，成本状态很干净。
              </div>
            )}
          </div>
        </Panel>
        <Panel title="风险队列">
          <div className="grid gap-3 sm:grid-cols-3">
            <RiskTile label="到期" value={reminders.filter((item) => item.kind === "expiry" || item.kind === "trial").length} />
            <RiskTile label="余额" value={reminders.filter((item) => item.kind === "balance").length} />
            <RiskTile label="闲置" value={reminders.filter((item) => item.kind === "idle" || item.kind === "low-value").length} />
          </div>
          <div className="mt-4 rounded-xl bg-ink-100 p-4 text-sm leading-6 text-[var(--muted)] dark:bg-ink-900">
            提醒规则来自到期日、试用结束、余额阈值、预算上限、使用频率和价值评分。后续接邮件或企业微信时可直接复用这套规则。
          </div>
        </Panel>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <ListPanel title="即将到期订阅" items={upcoming} empty="暂无 14 天内到期项目" onOpen={onOpen} />
        <ListPanel title="闲置订阅" items={idle} empty="暂无明显闲置项目" onOpen={onOpen} />
      </section>

      <section className="rounded-2xl border border-[var(--line)] bg-[var(--panel)] p-5 shadow-soft">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="text-lg font-semibold">企业 AI 工具采购和成本诊断</div>
            <div className="mt-1 text-sm text-[var(--muted)]">面向企业 AI 工具采购、预算治理、私有化部署和咨询服务。</div>
          </div>
          {account?.deployMode === "saas" && <button onClick={onUpgrade} className="btn-secondary shrink-0">预约诊断</button>}
        </div>
      </section>
    </div>
  );
}

function SubscriptionsView({
  items,
  settings,
  onAdd,
  onEdit,
  onOpen,
  onDelete,
  onImport,
  onExport,
  onTemplate
}: {
  items: AISubscription[];
  settings: AppSettings;
  onAdd: () => void;
  onEdit: (item: AISubscription) => void;
  onOpen: (item: AISubscription) => void;
  onDelete: (id: string) => void;
  onImport: (file: File) => void;
  onExport: () => void;
  onTemplate: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("全部");
  const [status, setStatus] = useState("全部");
  const [sort, setSort] = useState<"cost" | "expiry" | "updated">("cost");

  const filtered = useMemo(() => {
    return [...items]
      .filter((item) => {
        const text = `${item.platformName} ${item.planName} ${item.accountIdentifier} ${item.notes}`.toLowerCase();
        return text.includes(query.toLowerCase());
      })
      .filter((item) => type === "全部" || item.platformType === type)
      .filter((item) => status === "全部" || item.status === status)
      .sort((a, b) => {
        if (sort === "expiry") return (a.expiryDate || "9999").localeCompare(b.expiryDate || "9999");
        if (sort === "updated") return b.updatedAt.localeCompare(a.updatedAt);
        return monthlyEquivalent(b, settings) - monthlyEquivalent(a, settings);
      });
  }, [items, query, settings, sort, status, type]);

  return (
    <div className="space-y-5">
      <Panel
        title="筛选与批量操作"
        action={
          <div className="flex flex-wrap gap-2">
            <button onClick={onTemplate} className="btn-secondary">
              <FileSpreadsheet className="h-4 w-4" />
              模板
            </button>
            <button onClick={onExport} className="btn-secondary">
              <Download className="h-4 w-4" />
              导出
            </button>
            <button onClick={() => inputRef.current?.click()} className="btn-secondary">
              <Upload className="h-4 w-4" />
              导入
            </button>
            <button onClick={onAdd} className="btn-primary">
              <Plus className="h-4 w-4" />
              新增
            </button>
          </div>
        }
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onImport(file);
            event.target.value = "";
          }}
        />
        <div className="grid gap-3 lg:grid-cols-[1fr_180px_160px_160px]">
          <label className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索平台、套餐、账号或备注"
              className="field pl-9"
            />
          </label>
          <select value={type} onChange={(event) => setType(event.target.value)} className="field">
            <option>全部</option>
            {platformTypes.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="field">
            <option>全部</option>
            {subscriptionStatuses.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <select value={sort} onChange={(event) => setSort(event.target.value as typeof sort)} className="field">
            <option value="cost">按成本排序</option>
            <option value="expiry">按到期排序</option>
            <option value="updated">按更新时间</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-[var(--muted)]">
          <span className="rounded-full bg-ink-100 px-3 py-1 dark:bg-ink-900">CSV 字段数：{csvHeaders.length}</span>
          <span className="rounded-full bg-ink-100 px-3 py-1 dark:bg-ink-900">当前结果：{filtered.length}</span>
          <span className="rounded-full bg-ink-100 px-3 py-1 dark:bg-ink-900">低频高成本：{lowUsageHighCost(items, settings).length}</span>
        </div>
      </Panel>

      <Panel title="订阅列表">
        <div className="hidden overflow-hidden rounded-xl border border-[var(--line)] lg:block">
          <table className="w-full table-fixed text-left text-sm">
            <thead className="bg-ink-100 text-xs text-[var(--muted)] dark:bg-ink-900">
              <tr>
                <th className="w-[22%] px-4 py-3">平台</th>
                <th className="w-[12%] px-4 py-3">类型</th>
                <th className="w-[11%] px-4 py-3">月度</th>
                <th className="w-[12%] px-4 py-3">年度</th>
                <th className="w-[12%] px-4 py-3">累计</th>
                <th className="w-[10%] px-4 py-3">到期</th>
                <th className="w-[9%] px-4 py-3">状态</th>
                <th className="w-[12%] px-4 py-3 text-right">操作</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {filtered.map((item) => (
                <tr key={item.id} className="bg-[var(--panel-strong)]">
                  <td className="px-4 py-4">
                    <button onClick={() => onOpen(item)} className="flex max-w-full items-center gap-3 text-left">
                      <LogoMark logo={findCompany(item.platformName)?.logo ?? item.platformName.slice(0, 2).toUpperCase()} />
                      <span className="min-w-0">
                        <span className="block truncate font-semibold">{item.platformName}</span>
                        <span className="block truncate text-xs text-[var(--muted)]">{item.planName || item.accountIdentifier}</span>
                      </span>
                    </button>
                  </td>
                  <td className="px-4 py-4 text-[var(--muted)]">{item.platformType}</td>
                  <td className="px-4 py-4 font-semibold">{money(monthlyEquivalent(item, settings))}</td>
                  <td className="px-4 py-4 font-semibold">{money(annualCostForItem(item, settings))}</td>
                  <td className="px-4 py-4 font-semibold">{money(totalCostForItem(item, settings))}</td>
                  <td className="px-4 py-4">
                    <ExpiryBadge item={item} />
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge value={item.status} />
                    <div className="mt-1 text-xs text-[var(--muted)]">{item.usageFrequency}</div>
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => onEdit(item)} className="text-sm font-semibold text-signal-blue">编辑</button>
                      <button onClick={() => onDelete(item.id)} className="text-sm font-semibold text-signal-rose">删除</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-3 lg:hidden">
          {filtered.map((item) => (
            <button
              key={item.id}
              onClick={() => onOpen(item)}
              className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4 text-left"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <LogoMark logo={findCompany(item.platformName)?.logo ?? item.platformName.slice(0, 2).toUpperCase()} />
                    <div className="truncate font-semibold">{item.platformName}</div>
                  </div>
                  <div className="mt-1 text-xs text-[var(--muted)]">{item.platformType} · {item.planName}</div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="text-sm font-semibold">{money(monthlyEquivalent(item, settings))}</div>
                  <div className="mt-1 text-xs text-[var(--muted)]">年度 {money(annualCostForItem(item, settings))}</div>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <StatusBadge value={item.status} />
                <ExpiryBadge item={item} />
                <span className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold text-[var(--muted)] dark:bg-ink-900">
                  累计 {money(totalCostForItem(item, settings))}
                </span>
              </div>
            </button>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function SubscriptionForm({
  draft,
  onChange,
  onCancel,
  onSave
}: {
  draft: Draft;
  onChange: (draft: Draft) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const [uploadingInvoice, setUploadingInvoice] = useState(false);
  const [uploadError, setUploadError] = useState("");

  function set<K extends keyof Draft>(key: K, value: Draft[K]) {
    onChange({ ...draft, [key]: value });
  }

  function setPlatformType(value: (typeof platformTypes)[number]) {
    const currentCompany = findCompany(draft.platformName);
    const shouldResetCompany = currentCompany && !companyMatchesPlatformType(currentCompany, value);
    onChange({
      ...draft,
      platformType: value,
      platformName: shouldResetCompany ? "" : draft.platformName,
      website: shouldResetCompany ? "" : draft.website
    });
  }

  function setBillingMode(value: (typeof billingModes)[number]) {
    onChange({
      ...draft,
      billingMode: value,
      autoRenew: value !== "一次性付费"
    });
  }

  async function uploadInvoice(file: File) {
    setUploadingInvoice(true);
    setUploadError("");
    try {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch("/api/uploads", {
        method: "POST",
        body: form
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "上传失败。");
      set("invoiceFileName", data.url);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "上传失败。");
    } finally {
      setUploadingInvoice(false);
    }
  }

  function toggleUseCase(value: string) {
    const current = draft.primaryUseCases ?? [];
    set(
      "primaryUseCases",
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value]
    );
  }

  function toggleReminder(value: number) {
    const current = draft.reminderDays ?? [];
    set(
      "reminderDays",
      current.includes(value) ? current.filter((item) => item !== value) : [...current, value].sort((a, b) => b - a)
    );
  }

  return (
    <div className="space-y-5">
      <Panel title="基础信息">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <SelectField label="平台类型" value={draft.platformType ?? "通用大模型"} options={platformTypes} onChange={setPlatformType} />
          <PlatformCatalogField
            platformType={draft.platformType ?? "通用大模型"}
            value={draft.platformName ?? ""}
            onChange={(value) => {
              const company = findCompany(value);
              onChange({
                ...draft,
                platformName: value,
                website: draft.website || company?.website || ""
              });
            }}
          />
          <TextField label="官网链接" value={draft.website ?? ""} onChange={(value) => set("website", value)} />
          <TextField label="账号邮箱或手机号" value={draft.accountIdentifier ?? ""} onChange={(value) => set("accountIdentifier", value)} />
          <PlanCatalogField value={draft.planName ?? ""} onChange={(value) => set("planName", value)} />
          <SelectField label="订阅类型" value={draft.subscriptionType ?? "月付"} options={subscriptionTypes} onChange={(value) => set("subscriptionType", value)} />
          <SelectField label="订阅方式" value={draft.billingMode ?? "一次性付费"} options={billingModes} onChange={setBillingMode} />
          <NumberField label="支付金额" value={Number(draft.amount ?? 0)} emptyWhenZero onChange={(value) => set("amount", value)} />
          <SelectField label="币种" value={draft.currency ?? "CNY"} options={currencies} onChange={(value) => set("currency", value)} />
          <SelectField label="支付方式" value={draft.paymentMethod ?? "其他"} options={paymentMethods} onChange={(value) => set("paymentMethod", value)} />
          <TextField label="购买日期" type="date" value={draft.purchaseDate ?? ""} onChange={(value) => set("purchaseDate", value)} />
          <TextField label="到期日期" type="date" value={draft.expiryDate ?? ""} onChange={(value) => set("expiryDate", value)} />
          <SelectField label="当前状态" value={draft.status ?? "在用"} options={subscriptionStatuses} onChange={(value) => set("status", value)} />
          <SelectField label="使用频率" value={draft.usageFrequency ?? "中"} options={usageFrequencies} onChange={(value) => set("usageFrequency", value)} />
          <TextField label="取消订阅入口" value={draft.cancelUrl ?? ""} onChange={(value) => set("cancelUrl", value)} />
          <InvoiceUploadField
            value={draft.invoiceFileName ?? ""}
            uploading={uploadingInvoice}
            error={uploadError}
            onChange={(value) => set("invoiceFileName", value)}
            onUpload={uploadInvoice}
          />
        </div>
      </Panel>

      <Panel title="AI 专属成本字段">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <NumberField label="本月 Token 消耗" value={Number(draft.monthlyTokens ?? 0)} onChange={(value) => set("monthlyTokens", value)} />
          <NumberField label="输入 Token" value={Number(draft.inputTokens ?? 0)} onChange={(value) => set("inputTokens", value)} />
          <NumberField label="输出 Token" value={Number(draft.outputTokens ?? 0)} onChange={(value) => set("outputTokens", value)} />
          <NumberField label="本月 API 费用" value={Number(draft.monthlyApiCost ?? 0)} onChange={(value) => set("monthlyApiCost", value)} />
          <NumberField label="当前余额" value={Number(draft.currentBalance ?? 0)} onChange={(value) => set("currentBalance", value)} />
          <NumberField label="余额提醒阈值" value={Number(draft.lowBalanceThreshold ?? 0)} onChange={(value) => set("lowBalanceThreshold", value)} />
          <TextField label="额度重置时间" type="date" value={draft.resetDate ?? ""} onChange={(value) => set("resetDate", value)} />
          <TextField label="常用模型" value={draft.commonModels ?? ""} onChange={(value) => set("commonModels", value)} />
          <NumberField label="成本价值评分" value={Number(draft.valueScore ?? 70)} min={0} max={100} onChange={(value) => set("valueScore", value)} />
          <SelectField
            label="是否建议保留"
            value={draft.keepRecommendation ?? "建议观察"}
            options={["建议保留", "建议观察", "建议降级", "建议取消"] as const}
            onChange={(value) => set("keepRecommendation", value)}
          />
          <TextField label="部门" value={draft.teamDepartment ?? ""} onChange={(value) => set("teamDepartment", value)} />
          <TextField label="成员" value={draft.ownerMember ?? ""} onChange={(value) => set("ownerMember", value)} />
        </div>
        <div className="mt-5 grid gap-5 xl:grid-cols-2">
          <ApplicationDirectionField
            value={draft.primaryUseCases ?? []}
            onToggle={toggleUseCase}
            onChange={(value) => set("primaryUseCases", value)}
          />
          <UsagePlatformField
            value={draft.usagePlatforms ?? []}
            onChange={(value) => set("usagePlatforms", value)}
          />
        </div>
      </Panel>

      <Panel title="提醒与备注">
        <div className="flex flex-wrap gap-2">
          {[
            [7, "到期前 7 天"],
            [3, "到期前 3 天"],
            [0, "到期当天"]
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => toggleReminder(Number(value))}
              className={cn(
                "rounded-full border px-3 py-1.5 text-sm",
                draft.reminderDays?.includes(Number(value))
                  ? "border-signal-emerald bg-signal-emerald text-white"
                  : "border-[var(--line)] bg-[var(--panel-strong)] text-[var(--muted)]"
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="mt-4 block">
          <span className="mb-2 block text-sm font-semibold">备注</span>
          <textarea
            value={draft.notes ?? ""}
            onChange={(event) => set("notes", event.target.value)}
            rows={4}
            className="field min-h-28 resize-y"
            placeholder="记录取消路径、发票说明、主要使用场景或降级判断"
          />
        </label>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-end">
          <button onClick={onCancel} className="btn-secondary">
            取消
          </button>
          <button onClick={onSave} className="btn-primary">
            <CheckCircle2 className="h-4 w-4" />
            保存订阅
          </button>
        </div>
      </Panel>
    </div>
  );
}

function DetailView({
  item,
  settings,
  onBack,
  onEdit,
  onDelete
}: {
  item: AISubscription;
  settings: AppSettings;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const cost = monthlyEquivalent(item, settings);
  const annualCost = annualCostForItem(item, settings);
  const totalCost = totalCostForItem(item, settings);

  return (
    <div className="space-y-5">
      <Panel
        title={item.platformName}
        action={
          <div className="flex gap-2">
            <button onClick={onBack} className="btn-secondary">返回</button>
            <button onClick={onEdit} className="btn-secondary">编辑</button>
            <button onClick={onDelete} className="btn-danger">删除</button>
          </div>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <InfoBox label="套餐" value={item.planName || "-"} />
          <InfoBox label="月度折算成本" value={money(cost)} />
          <InfoBox label="年度预估成本" value={money(annualCost)} />
          <InfoBox label="累计总成本" value={money(totalCost)} />
          <InfoBox label="到期日期" value={item.expiryDate || "-"} />
        </div>
        <div className="mt-5 grid gap-5 xl:grid-cols-[0.75fr_1.25fr]">
          <div className="space-y-3">
            <DetailRow label="类型" value={item.platformType} />
            <DetailRow label="账号" value={item.accountIdentifier} />
            <DetailRow label="支付" value={`${item.amount} ${item.currency} · ${item.paymentMethod}`} />
            <DetailRow label="订阅类型" value={item.subscriptionType} />
            <DetailRow label="订阅方式" value={item.billingMode ?? (item.autoRenew ? "自动扣款" : "一次性付费")} />
            <DetailRow label="应用方向" value={item.primaryUseCases?.length ? item.primaryUseCases.join("、") : "-"} />
            <DetailRow label="应用工具" value={item.usagePlatforms?.length ? item.usagePlatforms.join("、") : "-"} />
            <DetailRow label="取消入口" value={item.cancelUrl || "-"} />
            <InvoiceDetailRow value={item.invoiceFileName} />
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
            <div className="text-sm font-semibold">成本分析</div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <InfoBox label="本月 API 费用" value={money(item.monthlyApiCost)} />
              <InfoBox label="Token 消耗" value={String(item.monthlyTokens.toLocaleString("zh-CN"))} />
              <InfoBox label="余额" value={`${item.currentBalance} ${item.currency}`} />
              <InfoBox label="价值评分" value={`${item.valueScore}/100`} />
            </div>
            <div className="mt-4 rounded-xl bg-ink-100 p-4 text-sm leading-6 dark:bg-ink-900">
              {item.keepRecommendation}：{item.notes || "暂无备注。"}
            </div>
          </div>
        </div>
      </Panel>
    </div>
  );
}

function ReportsView({
  items,
  settings,
  account,
  onUpgrade
}: {
  items: AISubscription[];
  settings: AppSettings;
  account: AccountState | null;
  onUpgrade: () => void;
}) {
  const report = useMemo(() => buildMonthlyReport(items, settings), [items, settings]);
  const stats = useMemo(() => dashboardStats(items, settings), [items, settings]);
  const ranking = platformRanking(items, settings).slice(0, 8);
  const max = Math.max(...ranking.map((item) => item.annualCostBase), 1);
  const trend = useMemo(() => buildTrend(items, settings), [items, settings]);
  const maxTrend = Math.max(...trend.map((item) => item.value), 1);
  const directions = applicationDirectionBreakdown(items, settings).slice(0, 6);
  const tools = usagePlatformBreakdown(items, settings).slice(0, 6);
  const locked = account?.deployMode === "saas" && !account.plan.allowAiReport;

  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        <MetricCard title="月度总支出" value={money(report.totalSpend)} icon={CircleDollarSign} tone="blue" />
        <MetricCard title="年度预估成本" value={money(stats.yearSpend)} icon={Gauge} tone="emerald" />
        <MetricCard title="累计总成本" value={money(stats.totalSpend)} icon={Database} tone="violet" />
        <MetricCard title="API 支出" value={money(report.apiSpend)} icon={Database} tone="emerald" />
        <MetricCard title="闲置浪费" value={money(report.idleWaste)} icon={AlertTriangle} tone="rose" />
      </section>
      <Panel title={`${report.month} AI 成本报告`}>
        <div className="mb-6 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">近 6 个月支出趋势</div>
              <div className="mt-1 text-xs text-[var(--muted)]">按购买记录、月付折算和 API 费用估算</div>
            </div>
            <ArrowDownUp className="h-4 w-4 text-[var(--muted)]" />
          </div>
          <div className="grid h-44 grid-cols-6 items-end gap-3">
            {trend.map((item) => (
              <div key={item.month} className="flex h-full flex-col justify-end gap-2">
                <div
                  className="rounded-t-lg bg-signal-blue/80"
                  style={{ height: `${Math.max((item.value / maxTrend) * 100, 8)}%` }}
                  title={`${item.month}: ${money(item.value)}`}
                />
                <div className="truncate text-center text-xs text-[var(--muted)]">{item.month.slice(5)}</div>
              </div>
            ))}
          </div>
        </div>
        <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
          <div className="space-y-3">
            {ranking.map((item) => (
              <div key={item.id}>
                <div className="mb-1 flex items-center justify-between text-sm">
                  <span className="font-semibold">{item.platformName}</span>
                  <span>{money(item.annualCostBase)}</span>
                </div>
                <div className="h-2 rounded-full bg-ink-100 dark:bg-ink-900">
                  <div
                    className="h-full rounded-full bg-signal-blue"
                    style={{ width: `${Math.max((item.annualCostBase / max) * 100, 4)}%` }}
                  />
                </div>
                <div className="mt-1 text-xs text-[var(--muted)]">
                  月度 {money(item.monthlyCostBase)} · 累计 {money(item.totalCostBase)}
                </div>
              </div>
            ))}
          </div>
          <div className="relative space-y-3">
            <div className={cn("space-y-3", locked && "select-none blur-sm")}>
              {report.recommendations.map((item) => (
                <div key={item} className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4 text-sm leading-6">
                  {item}
                </div>
              ))}
              <div className="rounded-xl border border-signal-blue/20 bg-signal-blue/10 p-4 text-sm font-semibold leading-6 text-signal-blue">
                {report.budgetAdvice}
              </div>
            </div>
            {locked && (
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-[var(--panel)]/70 p-4 text-center backdrop-blur-sm">
                <div>
                  <div className="font-semibold">升级 Pro 查看完整 AI 月报建议</div>
                  <button onClick={onUpgrade} className="btn-primary mt-3">升级 Pro</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </Panel>
      <section className="grid gap-5 xl:grid-cols-2">
        <MiniBreakdownPanel title="应用方向年度成本" items={directions.map((item) => ({ label: item.label, value: item.annualCost }))} />
        <MiniBreakdownPanel title="应用工具月度成本" items={tools.map((item) => ({ label: item.label, value: item.monthlyCost }))} />
      </section>
    </div>
  );
}

function RemindersView({
  reminders,
  onOpen
}: {
  reminders: CostReminder[];
  onOpen: (subscriptionId: string) => void;
}) {
  const groups = [
    { title: "紧急", level: "critical" as const },
    { title: "需要处理", level: "warning" as const },
    { title: "观察", level: "info" as const }
  ];

  return (
    <div className="space-y-5">
      <section className="grid gap-3 sm:grid-cols-3">
        <MetricCard title="紧急提醒" value={`${reminders.filter((item) => item.level === "critical").length} 个`} icon={AlertTriangle} tone="rose" />
        <MetricCard title="待处理提醒" value={`${reminders.filter((item) => item.level === "warning").length} 个`} icon={Bell} tone="amber" />
        <MetricCard title="观察提醒" value={`${reminders.filter((item) => item.level === "info").length} 个`} icon={ListFilter} tone="blue" />
      </section>

      <div className="grid gap-5 xl:grid-cols-3">
        {groups.map((group) => {
          const scoped = reminders.filter((item) => item.level === group.level);
          return (
            <Panel key={group.level} title={group.title}>
              <div className="space-y-3">
                {scoped.map((reminder) => (
                  <ReminderCard
                    key={reminder.id}
                    reminder={reminder}
                    onOpen={() => {
                      if (reminder.subscriptionId) onOpen(reminder.subscriptionId);
                    }}
                  />
                ))}
                {!scoped.length && (
                  <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--panel-strong)] p-5 text-center text-sm text-[var(--muted)]">
                    暂无{group.title}项
                  </div>
                )}
              </div>
            </Panel>
          );
        })}
      </div>
    </div>
  );
}

function WishPoolView({
  currentUser,
  wishes,
  onAdd,
  onLike
}: {
  currentUser: User;
  wishes: Wish[];
  onAdd: (title: string, description: string) => Promise<void>;
  onLike: (id: string) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!title.trim()) return;
    setBusy(true);
    try {
      await onAdd(title, description);
      setTitle("");
      setDescription("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      <Panel title="提交想要的功能">
        <div className="grid gap-4 lg:grid-cols-[0.8fr_1.2fr_auto]">
          <TextField label="功能名称" value={title} onChange={setTitle} placeholder="例如：自动识别邮箱账单" />
          <label className="block">
            <span className="mb-2 block text-sm font-semibold">补充说明</span>
            <input
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="说明使用场景、痛点或希望怎么实现"
              className="field"
            />
          </label>
          <div className="flex items-end">
            <button disabled={busy || !title.trim()} onClick={submit} className="btn-primary w-full disabled:opacity-50">
              <Heart className="h-4 w-4" />
              许愿
            </button>
          </div>
        </div>
      </Panel>

      <Panel title="大家的愿望">
        <div className="space-y-3">
          {wishes.map((wish, index) => {
            const liked = wish.likedBy.includes(currentUser.id);
            return (
              <div key={wish.id} className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold dark:bg-ink-900">
                        #{index + 1}
                      </span>
                      <span className="rounded-full bg-signal-blue/10 px-2.5 py-1 text-xs font-semibold text-signal-blue">
                        {wish.status}
                      </span>
                    </div>
                    <div className="mt-3 text-base font-semibold">{wish.title}</div>
                    {wish.description && (
                      <div className="mt-1 text-sm leading-6 text-[var(--muted)]">{wish.description}</div>
                    )}
                    <div className="mt-2 text-xs text-[var(--muted)]">
                      {wish.authorName} · {new Date(wish.createdAt).toLocaleDateString("zh-CN")}
                    </div>
                  </div>
                  <button
                    onClick={() => onLike(wish.id)}
                    className={cn(
                      "flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition",
                      liked
                        ? "border-signal-rose bg-signal-rose text-white"
                        : "border-[var(--line)] bg-[var(--panel)] hover:border-signal-rose/40 hover:text-signal-rose"
                    )}
                  >
                    <Heart className={cn("h-4 w-4", liked && "fill-current")} />
                    {wish.likes}
                  </button>
                </div>
              </div>
            );
          })}
          {!wishes.length && (
            <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--panel-strong)] p-8 text-center text-sm text-[var(--muted)]">
              还没有愿望，先写下第一个想实现的功能。
            </div>
          )}
        </div>
      </Panel>
    </div>
  );
}

function SettingsView({
  settings,
  onChange,
  onSave
}: {
  settings: AppSettings;
  onChange: (settings: AppSettings) => void;
  onSave: (settings: AppSettings) => void;
}) {
  function setRate(currency: keyof AppSettings["rates"], value: number) {
    onChange({ ...settings, rates: { ...settings.rates, [currency]: value } });
  }

  return (
    <div className="space-y-5">
      <Panel title="预算与提醒">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <SelectField label="基础币种" value={settings.baseCurrency} options={currencies} onChange={(value) => onChange({ ...settings, baseCurrency: value })} />
          <NumberField label="本月预算" value={settings.monthlyBudget} onChange={(value) => onChange({ ...settings, monthlyBudget: value })} />
          <NumberField label="默认余额提醒阈值" value={settings.lowBalanceDefault} onChange={(value) => onChange({ ...settings, lowBalanceDefault: value })} />
          <div className="flex items-end">
            <button onClick={() => onSave(settings)} className="btn-primary w-full">
              <CheckCircle2 className="h-4 w-4" />
              保存设置
            </button>
          </div>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="flex items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] px-4 py-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={settings.reminderEmailEnabled}
              onChange={(event) => onChange({ ...settings, reminderEmailEnabled: event.target.checked })}
            />
            邮件提醒开启
          </label>
          <label className="flex items-center gap-2 rounded-xl border border-dashed border-[var(--line)] bg-[var(--panel-strong)] px-4 py-3 text-sm font-semibold text-[var(--muted)]">
            <input
              type="checkbox"
              checked={settings.enterpriseBotReserved}
              onChange={(event) => onChange({ ...settings, enterpriseBotReserved: event.target.checked })}
            />
            企业微信 / 飞书机器人预留
          </label>
        </div>
      </Panel>
      <Panel title="汇率设置">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {currencies.map((currency) => (
            <NumberField
              key={currency}
              label={`${currency} -> CNY`}
              value={settings.rates[currency]}
              step={0.01}
              onChange={(value) => setRate(currency, value)}
            />
          ))}
        </div>
      </Panel>
    </div>
  );
}

function BrandBlock() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-ink-950 text-white shadow-glow dark:bg-white dark:text-ink-950">
        <Gauge className="h-5 w-5" />
      </div>
      <div>
        <div className="text-base font-semibold">AI 成本管家</div>
        <div className="text-xs text-[var(--muted)]">Subscription Cost OS</div>
      </div>
    </div>
  );
}

function NavButton({
  active,
  icon: Icon,
  label,
  onClick
}: {
  active: boolean;
  icon: typeof LayoutDashboard;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold transition",
        active
          ? "bg-ink-950 text-white shadow-glow dark:bg-white dark:text-ink-950"
          : "text-[var(--muted)] hover:bg-ink-100 dark:hover:bg-ink-900"
      )}
    >
      <Icon className="h-4 w-4" />
      {label}
    </button>
  );
}

function Panel({
  title,
  action,
  children
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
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

function MetricCard({
  title,
  value,
  icon: Icon,
  tone
}: {
  title: string;
  value: string;
  icon: typeof Gauge;
  tone: "blue" | "emerald" | "amber" | "rose" | "violet";
}) {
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

function ListPanel({
  title,
  items,
  empty,
  onOpen
}: {
  title: string;
  items: AISubscription[];
  empty: string;
  onOpen: (item: AISubscription) => void;
}) {
  return (
    <Panel title={title}>
      {items.length ? (
        <div className="space-y-3">
          {items.map((item) => (
            <button
              key={item.id}
              onClick={() => onOpen(item)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] px-3 py-3 text-left"
            >
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold">{item.platformName}</div>
                <div className="truncate text-xs text-[var(--muted)]">{item.planName || item.platformType}</div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <ExpiryBadge item={item} />
                <ChevronRight className="h-4 w-4 text-[var(--muted)]" />
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--panel-strong)] p-6 text-center text-sm text-[var(--muted)]">
          {empty}
        </div>
      )}
    </Panel>
  );
}

function MiniBreakdownPanel({ title, items }: { title: string; items: { label: string; value: number }[] }) {
  const max = Math.max(...items.map((item) => item.value), 1);

  return (
    <Panel title={title}>
      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.label}>
            <div className="mb-1 flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate font-semibold">{item.label}</span>
              <span className="shrink-0 text-[var(--muted)]">{money(item.value)}</span>
            </div>
            <div className="h-2 rounded-full bg-ink-100 dark:bg-ink-900">
              <div
                className="h-full rounded-full bg-signal-cyan"
                style={{ width: `${Math.max((item.value / max) * 100, 5)}%` }}
              />
            </div>
          </div>
        ))}
        {!items.length && (
          <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--panel-strong)] p-6 text-center text-sm text-[var(--muted)]">
            暂无数据
          </div>
        )}
      </div>
    </Panel>
  );
}

function SplitBar({ label, value, total, color }: { label: string; value: number; total: number; color: string }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span>{label}</span>
        <span className="font-semibold">{money(value)}</span>
      </div>
      <div className="h-2 rounded-full bg-ink-100 dark:bg-ink-900">
        <div className={cn("h-full rounded-full", color)} style={{ width: `${Math.max((value / total) * 100, 4)}%` }} />
      </div>
    </div>
  );
}

function RiskTile({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
      <div className="text-xs text-[var(--muted)]">{label}</div>
      <div className="mt-2 text-2xl font-semibold">{value}</div>
    </div>
  );
}

function ReminderCard({ reminder, onOpen }: { reminder: CostReminder; onOpen: () => void }) {
  const tone =
    reminder.level === "critical"
      ? "border-signal-rose/25 bg-signal-rose/10 text-signal-rose"
      : reminder.level === "warning"
        ? "border-signal-amber/25 bg-signal-amber/10 text-signal-amber"
        : "border-signal-blue/20 bg-signal-blue/10 text-signal-blue";

  return (
    <button
      onClick={onOpen}
      className="w-full rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4 text-left transition hover:border-signal-blue/40"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{reminder.title}</div>
          <div className="mt-1 line-clamp-2 text-xs leading-5 text-[var(--muted)]">{reminder.message}</div>
        </div>
        <span className={cn("shrink-0 rounded-full border px-2 py-1 text-xs font-semibold", tone)}>
          {reminder.actionLabel}
        </span>
      </div>
      {(reminder.dueDate || reminder.amountImpact) && (
        <div className="mt-3 flex flex-wrap gap-2 text-xs text-[var(--muted)]">
          {reminder.dueDate && <span className="rounded-full bg-ink-100 px-2.5 py-1 dark:bg-ink-900">{reminder.dueDate}</span>}
          {typeof reminder.amountImpact === "number" && (
            <span className="rounded-full bg-ink-100 px-2.5 py-1 dark:bg-ink-900">
              影响 {money(reminder.amountImpact)}
            </span>
          )}
        </div>
      )}
    </button>
  );
}

function LogoMark({ logo, className }: { logo: string; className?: string }) {
  return (
    <span
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-ink-950 text-[11px] font-bold text-white dark:bg-white dark:text-ink-950",
        className
      )}
    >
      {logo}
    </span>
  );
}

function PlatformCatalogField({
  platformType,
  value,
  onChange
}: {
  platformType: (typeof platformTypes)[number];
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [customSelected, setCustomSelected] = useState(false);
  const companies = companiesForPlatformType(platformType);
  const selected = findCompany(value);
  const customMode = customSelected || Boolean(value && !selected);

  return (
    <div className="relative">
      <span className="mb-2 block text-sm font-semibold">平台名称</span>
      <button
        type="button"
        onClick={() => setOpen((next) => !next)}
        className="field flex items-center justify-between gap-2 text-left"
      >
        <span className="flex min-w-0 items-center gap-2">
          <LogoMark logo={selected?.logo ?? "+"} />
          <span className="truncate">{selected?.name ?? (value || "选择平台公司")}</span>
        </span>
        <ChevronRight className={cn("h-4 w-4 shrink-0 text-[var(--muted)] transition", open && "rotate-90")} />
      </button>
      {open && (
        <div className="absolute z-40 mt-2 max-h-72 w-full overflow-auto rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-2 shadow-soft">
          {companies.map((item) => (
            <button
              key={item.name}
              type="button"
              onClick={() => {
                setCustomSelected(item.name === "其他");
                onChange(item.name === "其他" ? "" : item.name);
                setOpen(false);
              }}
              className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm hover:bg-ink-100 dark:hover:bg-ink-900"
            >
              <LogoMark logo={item.logo} />
              <span className="min-w-0 flex-1 truncate font-semibold">{item.name}</span>
            </button>
          ))}
        </div>
      )}
      {customMode && (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="其他平台名称"
          className="field mt-2"
        />
      )}
    </div>
  );
}

function PlanCatalogField({
  value,
  onChange
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [customSelected, setCustomSelected] = useState(false);
  const selected = planCatalog.find((item) => item === value);
  const customMode = customSelected || Boolean(value && !selected);

  return (
    <div className="relative">
      <span className="mb-2 block text-sm font-semibold">套餐名称</span>
      <button
        type="button"
        onClick={() => setOpen((next) => !next)}
        className="field flex items-center justify-between gap-2 text-left"
      >
        <span className="truncate">{selected ?? (value || "选择套餐")}</span>
        <ChevronRight className={cn("h-4 w-4 shrink-0 text-[var(--muted)] transition", open && "rotate-90")} />
      </button>
      {open && (
        <div className="absolute z-40 mt-2 max-h-64 w-full overflow-auto rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-2 shadow-soft">
          {planCatalog.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setCustomSelected(item === "其他");
                onChange(item === "其他" ? "" : item);
                setOpen(false);
              }}
              className="block w-full rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-ink-100 dark:hover:bg-ink-900"
            >
              {item}
            </button>
          ))}
        </div>
      )}
      {customMode && (
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="其他套餐名称"
          className="field mt-2"
        />
      )}
    </div>
  );
}

function ApplicationDirectionField({
  value,
  onToggle,
  onChange
}: {
  value: string[];
  onToggle: (value: string) => void;
  onChange: (value: string[]) => void;
}) {
  const [custom, setCustom] = useState("");

  function addCustom() {
    const next = custom.trim();
    if (!next) return;
    if (!value.includes(next)) onChange([...value, next]);
    setCustom("");
  }

  return (
    <div>
      <div className="mb-2 text-sm font-semibold">应用方向（可多选）</div>
      <div className="flex max-h-48 flex-wrap gap-2 overflow-auto rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-2">
        {useCases.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => onToggle(item)}
            className={cn(
              "rounded-full border px-3 py-1.5 text-sm transition",
              value.includes(item)
                ? "border-signal-blue bg-signal-blue text-white"
                : "border-[var(--line)] bg-[var(--panel-strong)] text-[var(--muted)] hover:border-signal-blue/40"
            )}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input
          value={custom}
          onChange={(event) => setCustom(event.target.value)}
          placeholder="其他应用方向"
          className="field"
        />
        <button type="button" onClick={addCustom} className="btn-secondary shrink-0">
          添加
        </button>
      </div>
      {!!value.length && (
        <div className="mt-2 flex flex-wrap gap-2">
          {value.map((item) => (
            <span key={item} className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold dark:bg-ink-900">
              {item}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function UsagePlatformField({
  value,
  onChange
}: {
  value: string[];
  onChange: (value: string[]) => void;
}) {
  const [custom, setCustom] = useState("");

  function toggle(name: string) {
    if (name === "其他") return;
    onChange(value.includes(name) ? value.filter((item) => item !== name) : [...value, name]);
  }

  function addCustom() {
    const next = custom.trim();
    if (!next) return;
    if (!value.includes(next)) onChange([...value, next]);
    setCustom("");
  }

  return (
    <div>
      <div className="mb-2 text-sm font-semibold">应用工具 / 使用平台（可多选）</div>
      <div className="grid max-h-48 gap-2 overflow-auto rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-2 sm:grid-cols-2">
        {usagePlatformCatalog.map((item) => (
          <button
            key={item.name}
            type="button"
            onClick={() => toggle(item.name)}
            className={cn(
              "flex items-center gap-2 rounded-lg border px-2 py-2 text-left text-sm transition",
              value.includes(item.name)
                ? "border-signal-blue bg-signal-blue/10 text-signal-blue"
                : "border-[var(--line)] hover:border-signal-blue/40"
            )}
          >
            <LogoMark logo={item.logo} className="h-7 w-7 text-[10px]" />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{item.name}</span>
              <span className="block truncate text-xs text-[var(--muted)]">{item.group}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        <input
          value={custom}
          onChange={(event) => setCustom(event.target.value)}
          placeholder="其他使用平台"
          className="field"
        />
        <button type="button" onClick={addCustom} className="btn-secondary shrink-0">
          添加
        </button>
      </div>
      {!!value.length && (
        <div className="mt-2 flex flex-wrap gap-2">
          {value.map((item) => (
            <span key={item} className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold dark:bg-ink-900">
              {item}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function buildTrend(items: AISubscription[], settings: AppSettings) {
  const now = new Date();
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1);
    const month = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const value = items.reduce((sum, item) => {
      const bills = item.bills
        .filter((bill) => bill.date.startsWith(month))
        .reduce((billSum, bill) => billSum + bill.amount * (settings.rates[bill.currency] ?? 1), 0);
      const recurring =
        ["月付", "季度付", "半年付", "年付"].includes(item.subscriptionType) &&
        item.purchaseDate <= `${month}-31` &&
        item.status !== "已取消" &&
        item.status !== "暂停"
          ? monthlyEquivalent(item, settings)
          : 0;
      const api = month === `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}` ? item.monthlyApiCost * (settings.rates[item.currency] ?? 1) : 0;
      return sum + bills + recurring + api;
    }, 0);
    return { month, value };
  });
}

function TextField({
  label,
  value,
  onChange,
  placeholder,
  type = "text"
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold">{label}</span>
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="field"
      />
    </label>
  );
}

function NumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  emptyWhenZero = false
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  emptyWhenZero?: boolean;
}) {
  const displayValue = emptyWhenZero && value === 0 ? "" : Number.isFinite(value) ? String(value) : "";

  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold">{label}</span>
      <input
        type="number"
        value={displayValue}
        min={min}
        max={max}
        step={step}
        onChange={(event) => onChange(event.target.value === "" ? 0 : Number(event.target.value))}
        className="field"
      />
    </label>
  );
}

function SelectField<T extends readonly string[]>({
  label,
  value,
  options,
  onChange
}: {
  label: string;
  value: T[number];
  options: T;
  onChange: (value: T[number]) => void;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold">{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as T[number])} className="field">
        {options.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
    </label>
  );
}

function InvoiceUploadField({
  value,
  uploading,
  error,
  onChange,
  onUpload
}: {
  value: string;
  uploading: boolean;
  error: string;
  onChange: (value: string) => void;
  onUpload: (file: File) => Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold">发票或账单截图</span>
      <div className="flex gap-2">
        <input
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="上传后自动填入路径，也可手动记录文件名"
          className="field min-w-0 flex-1"
        />
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/heic,application/pdf"
          className="hidden"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (file) await onUpload(file);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="btn-secondary shrink-0"
          disabled={uploading}
        >
          <Upload className="h-4 w-4" />
          {uploading ? "上传中" : "上传"}
        </button>
      </div>
      {error && <div className="mt-2 text-xs font-semibold text-signal-rose">{error}</div>}
    </label>
  );
}

function IconButton({
  children,
  title,
  onClick
}: {
  children: React.ReactNode;
  title: string;
  onClick: () => void;
}) {
  return (
    <button
      title={title}
      aria-label={title}
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] text-[var(--muted)] transition hover:border-signal-blue/40 hover:text-signal-blue"
    >
      {children}
    </button>
  );
}

function StatusBadge({ value }: { value: string }) {
  const tone =
    value === "在用"
      ? "bg-signal-emerald/12 text-signal-emerald"
      : value === "闲置" || value === "已取消"
        ? "bg-signal-rose/12 text-signal-rose"
        : "bg-signal-amber/12 text-signal-amber";
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", tone)}>{value}</span>;
}

function ExpiryBadge({ item }: { item: AISubscription }) {
  const days = item.expiryDate ? Math.ceil((new Date(`${item.expiryDate}T23:59:59`).getTime() - Date.now()) / 86_400_000) : 999;
  const tone =
    days < 0
      ? "bg-signal-rose/12 text-signal-rose"
      : days <= 3
        ? "bg-signal-rose/12 text-signal-rose"
        : days <= 7
          ? "bg-signal-amber/12 text-signal-amber"
          : "bg-ink-100 text-[var(--muted)] dark:bg-ink-900";
  const text = !item.expiryDate ? "未设置" : days < 0 ? "已到期" : `${days} 天`;
  return <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", tone)}>{text}</span>;
}

function InfoBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] p-4">
      <div className="text-xs text-[var(--muted)]">{label}</div>
      <div className="mt-2 truncate text-base font-semibold">{value}</div>
    </div>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] px-4 py-3 text-sm">
      <span className="shrink-0 text-[var(--muted)]">{label}</span>
      <span className="min-w-0 break-words text-right font-semibold">{value}</span>
    </div>
  );
}

function InvoiceDetailRow({ value }: { value: string }) {
  const isLink = value.startsWith("/api/uploads/");
  return (
    <div className="flex items-start justify-between gap-4 rounded-xl border border-[var(--line)] bg-[var(--panel-strong)] px-4 py-3 text-sm">
      <span className="shrink-0 text-[var(--muted)]">发票/账单截图</span>
      {isLink ? (
        <a
          href={value}
          target="_blank"
          rel="noreferrer"
          className="min-w-0 break-words text-right font-semibold text-signal-blue"
        >
          查看文件
        </a>
      ) : (
        <span className="min-w-0 break-words text-right font-semibold">{value || "-"}</span>
      )}
    </div>
  );
}

function money(value: number) {
  return new Intl.NumberFormat("zh-CN", {
    style: "currency",
    currency: "CNY",
    maximumFractionDigits: 0
  }).format(Number.isFinite(value) ? value : 0);
}
