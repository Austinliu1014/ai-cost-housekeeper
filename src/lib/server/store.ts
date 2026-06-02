import { promises as fs } from "node:fs";
import path from "node:path";
import { createHash, pbkdf2Sync, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import {
  agentBillingCycles,
  agentToolTypes,
  agentUsageFrequencies,
  buildApiProviderSeed,
  commercialUseAllowedValues,
  costSources,
  dataSensitivityLevels,
  deploymentTypes,
  keepRecommendations,
  mergeDefaultUseCases,
  modelSources,
  pricingTypes,
  purchaseStatuses
} from "@/lib/agent-tool-catalog";
import { defaultPlans, defaultSettings, demoSubscriptions, publicUser } from "@/lib/defaults";
import {
  type AgentTool,
  billingModes,
  currencies,
  paymentMethods,
  platformTypes,
  subscriptionStatuses,
  subscriptionTypes,
  usageFrequencies,
  type AISubscription,
  type AppSettings,
  type AuditLog,
  type DeployMode,
  type EnterpriseLead,
  type ManualPaymentMethod,
  type Notification,
  type Order,
  type OwnerType,
  type PaymentProof,
  type PaymentSettings,
  type PaymentProvider,
  type Plan,
  type PrivateUser,
  type RedemptionCode,
  type RedemptionDuration,
  type Reminder,
  type Session,
  type StoreShape,
  type User,
  type UserSubscription,
  type PlanCode,
  type ApiProvider,
  type ModelAsset
} from "@/lib/types";
import { uid } from "@/lib/utils";
import { uploadExists } from "@/lib/server/storage";

const dataDir = process.env.AI_COST_DATA_DIR || path.join(process.cwd(), ".data");
const storePath = path.join(dataDir, "ai-cost-housekeeper.json");
const SESSION_TTL_DAYS = 14;
const manualPaymentMethods = ["wechat_qr", "alipay_qr", "bank_transfer", "other"] as const;
const SUPABASE_APP_STATE_ID = "default";

export function getDeployMode(): DeployMode {
  return process.env.DEPLOY_MODE === "saas" ? "saas" : "local";
}

function supabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") ?? "";
}

function useSupabasePersistence() {
  return getDeployMode() === "saas" && Boolean(supabaseUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function allowSaasLocalJson() {
  return process.env.ALLOW_SAAS_LOCAL_JSON === "true";
}

function missingSaasPersistence() {
  return getDeployMode() === "saas" && !useSupabasePersistence() && !allowSaasLocalJson();
}

export function getPersistenceProvider() {
  if (missingSaasPersistence()) return "unconfigured";
  return useSupabasePersistence() ? "supabase_postgres_jsonb" : "local_json";
}

function supabaseHeaders(extra?: HeadersInit) {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) throw new Error("缺少 SUPABASE_SERVICE_ROLE_KEY。");
  return {
    apikey: serviceKey,
    authorization: `Bearer ${serviceKey}`,
    ...extra
  };
}

function createEmptyStore(): StoreShape {
  return {
    users: [],
    sessions: [],
    subscriptions: [],
    agentTools: [],
    toolUseCases: mergeDefaultUseCases([]),
    apiProviders: [],
    modelAssets: [],
    settings: {},
    wishes: [],
    plans: defaultPlans,
    userSubscriptions: [],
    orders: [],
    paymentProofs: [],
    paymentTransactions: [],
    notifications: [],
    paymentSettings: defaultPaymentSettings(),
    redemptionCodes: [],
    redemptionRecords: [],
    teams: [],
    teamMembers: [],
    reminders: [],
    auditLogs: [],
    enterpriseLeads: []
  };
}

function defaultPaymentSettings(): PaymentSettings {
  return {
    id: "payment-settings-default",
    wechatQrUrl: process.env.NEXT_PUBLIC_WECHAT_QR_URL || "/payment/wechat-qr.png",
    alipayQrUrl: process.env.NEXT_PUBLIC_ALIPAY_QR_URL || "/payment/alipay-qr.png",
    bankAccountName: process.env.BANK_ACCOUNT_NAME ?? "",
    bankAccountNo: process.env.BANK_ACCOUNT_NO ?? "",
    bankName: process.env.BANK_NAME ?? "",
    paymentInstruction: "付款备注请填写：注册邮箱 + 套餐名称。例如：test@example.com Pro年付。",
    updatedAt: new Date().toISOString()
  };
}

const subscriptionSchema = z.object({
  platformName: z.string().min(1),
  platformType: z.enum(platformTypes).default("通用大模型"),
  website: z.string().optional().default(""),
  accountIdentifier: z.string().optional().default(""),
  planName: z.string().optional().default(""),
  subscriptionType: z.enum(subscriptionTypes).default("月付"),
  billingMode: z.enum(billingModes).default("一次性付费"),
  amount: z.coerce.number().min(0).default(0),
  currency: z.enum(currencies).default("CNY"),
  paymentMethod: z.enum(paymentMethods).default("其他"),
  purchaseDate: z.string().optional().default(""),
  expiryDate: z.string().optional().default(""),
  autoRenew: z.coerce.boolean().default(false),
  status: z.enum(subscriptionStatuses).default("在用"),
  usageFrequency: z.enum(usageFrequencies).default("中"),
  notes: z.string().optional().default(""),
  cancelUrl: z.string().optional().default(""),
  invoiceFileName: z.string().optional().default(""),
  monthlyTokens: z.coerce.number().min(0).default(0),
  inputTokens: z.coerce.number().min(0).default(0),
  outputTokens: z.coerce.number().min(0).default(0),
  monthlyApiCost: z.coerce.number().min(0).default(0),
  currentBalance: z.coerce.number().min(0).default(0),
  resetDate: z.string().optional().default(""),
  commonModels: z.string().optional().default(""),
  usagePlatforms: z.array(z.string()).default([]),
  primaryUseCases: z.array(z.string()).default([]),
  valueScore: z.coerce.number().min(0).max(100).default(70),
  keepRecommendation: z
    .enum(["建议保留", "建议观察", "建议降级", "建议取消"])
    .default("建议观察"),
  reminderDays: z.array(z.number()).default([7, 3, 0]),
  lowBalanceThreshold: z.coerce.number().min(0).default(0),
  teamDepartment: z.string().optional().default("个人"),
  ownerMember: z.string().optional().default("主账号"),
  bills: z
    .array(
      z.object({
        id: z.string().optional(),
        date: z.string(),
        amount: z.coerce.number(),
        currency: z.enum(currencies),
        category: z.enum(["会员费", "API 费用", "充值", "其他"]),
        note: z.string().optional().default("")
      })
    )
    .default([]),
  usageLogs: z
    .array(
      z.object({
        id: z.string().optional(),
        month: z.string(),
        inputTokens: z.coerce.number().default(0),
        outputTokens: z.coerce.number().default(0),
        apiCost: z.coerce.number().default(0),
        note: z.string().optional().default("")
      })
    )
    .default([])
});

export type SubscriptionInput = z.input<typeof subscriptionSchema>;

const agentToolSchema = z.object({
  ownerType: z.enum(["user", "team"]).optional(),
  ownerId: z.string().optional(),
  name: z.string().min(1, "请填写工具名称。"),
  vendor: z.string().optional().default(""),
  officialUrl: z.string().optional().default(""),
  description: z.string().optional().default(""),
  toolType: z.enum(agentToolTypes).default("custom"),
  logoUrl: z.string().optional().default(""),
  tags: z.array(z.string()).default([]),
  purchaseStatus: z.enum(purchaseStatuses).default("unknown"),
  pricingType: z.enum(pricingTypes).default("unknown"),
  priceAmount: z.coerce.number().min(0).default(0),
  currency: z.enum(currencies).default("CNY"),
  billingCycle: z.enum(agentBillingCycles).default("none"),
  purchaseDate: z.string().optional().default(""),
  expiryDate: z.string().optional().default(""),
  autoRenew: z.coerce.boolean().default(false),
  paymentMethod: z.string().optional().default(""),
  accountIdentifier: z.string().optional().default(""),
  modelSource: z.enum(modelSources).default("unknown"),
  costSource: z.enum(costSources).default("unknown"),
  builtinModelName: z.string().optional().default(""),
  builtinModelPrice: z.string().optional().default(""),
  selectedModelId: z.string().optional().default(""),
  selectedApiProviderId: z.string().optional().default(""),
  allowExternalApiKey: z.coerce.boolean().default(false),
  allowBuiltinModel: z.coerce.boolean().default(true),
  allowLocalModel: z.coerce.boolean().default(false),
  allowModelSwitch: z.coerce.boolean().default(false),
  primaryDomain: z.string().optional().default(""),
  useCaseIds: z.array(z.string()).default([]),
  suitableTasks: z.array(z.string()).default([]),
  unsuitableTasks: z.array(z.string()).default([]),
  usageFrequency: z.enum(agentUsageFrequencies).default("medium"),
  monthlyUsageCount: z.coerce.number().min(0).default(0),
  monthlyCostEstimate: z.coerce.number().min(0).default(0),
  valueScore: z.coerce.number().min(1).max(10).default(7),
  efficiencyScore: z.coerce.number().min(1).max(10).default(7),
  costPerformanceScore: z.coerce.number().min(1).max(10).default(7),
  keepRecommendation: z.enum(keepRecommendations).default("observe"),
  replacementToolIds: z.array(z.string()).default([]),
  deploymentType: z.enum(deploymentTypes).default("unknown"),
  dataSensitivityLevel: z.enum(dataSensitivityLevels).default("unknown"),
  commercialUseAllowed: z.enum(commercialUseAllowedValues).default("unknown"),
  notes: z.string().optional().default(""),
  linkedSubscriptionId: z.string().optional().default("")
});

export type AgentToolInput = z.input<typeof agentToolSchema>;

async function ensureStoreFile() {
  await fs.mkdir(path.dirname(storePath), { recursive: true });
  try {
    await fs.access(storePath);
  } catch {
    await writeStore(createEmptyStore());
  }
}

function normalizeStore(store: StoreShape) {
  store.users ??= [];
  store.sessions ??= [];
  store.subscriptions ??= [];
  store.agentTools ??= [];
  store.toolUseCases = mergeDefaultUseCases(store.toolUseCases ?? []);
  store.apiProviders ??= [];
  store.modelAssets ??= [];
  store.settings ??= {};
  store.wishes ??= [];
  store.plans = mergePlans(store.plans ?? []);
  store.userSubscriptions ??= [];
  store.orders ??= [];
  store.orders = store.orders.map((order) => ({
    ...order,
    status: normalizeOrderStatus(order.status as string),
    paymentMethod: order.paymentMethod ?? "",
    metadata: order.metadata ?? {},
    expiredAt: order.expiredAt ?? order.updatedAt ?? order.createdAt
  }));
  store.paymentProofs ??= [];
  store.paymentTransactions ??= [];
  store.notifications ??= [];
  store.paymentSettings = {
    ...defaultPaymentSettings(),
    ...(store.paymentSettings ?? {}),
    wechatQrUrl: process.env.NEXT_PUBLIC_WECHAT_QR_URL || store.paymentSettings?.wechatQrUrl || "/payment/wechat-qr.png",
    alipayQrUrl: process.env.NEXT_PUBLIC_ALIPAY_QR_URL || store.paymentSettings?.alipayQrUrl || "/payment/alipay-qr.png"
  };
  store.redemptionCodes ??= [];
  store.redemptionRecords ??= [];
  seedLocalRedemptionCodes(store);
  store.teams ??= [];
  store.teamMembers ??= [];
  store.reminders ??= [];
  store.auditLogs ??= [];
  store.enterpriseLeads ??= [];
  return store;
}

function normalizeOrderStatus(status: string): Order["status"] {
  if (status === "pending") return "pending_payment";
  if (status === "failed") return "rejected";
  if (["pending_payment", "pending_review", "paid", "rejected", "canceled", "refunded"].includes(status)) {
    return status as Order["status"];
  }
  return "pending_payment";
}

function seedLocalRedemptionCodes(store: StoreShape) {
  if (getDeployMode() !== "local" || store.redemptionCodes.length > 0) return;
  const proPlan = store.plans.find((plan) => plan.code === "pro_monthly");
  if (!proPlan) return;
  const now = new Date().toISOString();
  const seeds: Array<{ code: string; duration: RedemptionDuration; note: string }> = [
    { code: "LOCAL-MONTH", duration: "one_month", note: "本地测试兑换码：1 个月 Pro" },
    { code: "LOCAL-QUARTER", duration: "one_quarter", note: "本地测试兑换码：1 季度 Pro" },
    { code: "LOCAL-HALF", duration: "half_year", note: "本地测试兑换码：半年 Pro" },
    { code: "LOCAL-YEAR", duration: "one_year", note: "本地测试兑换码：1 年 Pro" }
  ];
  store.redemptionCodes.push(...seeds.map((seed): RedemptionCode => ({
    id: uid("redeem_code"),
    code: seed.code,
    planId: proPlan.id,
    duration: seed.duration,
    maxRedemptions: 1000,
    redeemedCount: 0,
    status: "active",
    note: seed.note,
    createdAt: now,
    updatedAt: now
  })));
}

function mergePlans(existing: StoreShape["plans"]) {
  const byCode = new Map(existing.map((plan) => [plan.code, plan]));
  return defaultPlans.map((plan) => ({ ...(byCode.get(plan.code) ?? {}), ...plan }));
}

async function readLocalStore(): Promise<StoreShape> {
  await ensureStoreFile();
  const raw = await fs.readFile(storePath, "utf8");
  return JSON.parse(raw) as StoreShape;
}

async function readSupabaseStore(): Promise<StoreShape> {
  const response = await fetch(
    `${supabaseUrl()}/rest/v1/app_state?id=eq.${SUPABASE_APP_STATE_ID}&select=data`,
    {
      headers: supabaseHeaders({ accept: "application/json" }),
      cache: "no-store"
    }
  );
  if (!response.ok) {
    throw new Error(`Supabase 数据库读取失败：${response.status} ${await response.text()}`);
  }
  const rows = (await response.json()) as Array<{ data: StoreShape }>;
  if (rows[0]?.data) return rows[0].data;

  const empty = createEmptyStore();
  await writeSupabaseStore(empty);
  return empty;
}

async function readStore(): Promise<StoreShape> {
  if (missingSaasPersistence()) {
    throw new Error("SaaS 模式必须配置 Supabase/PostgreSQL 持久化，或显式设置 ALLOW_SAAS_LOCAL_JSON=true。");
  }
  const rawStore = useSupabasePersistence() ? await readSupabaseStore() : await readLocalStore();
  const store = normalizeStore(rawStore);
  store.subscriptions = (store.subscriptions ?? []).map((item) => ({
    ...item,
    ownerType: item.ownerType ?? "user",
    ownerId: item.ownerId ?? item.userId,
    createdByUserId: item.createdByUserId ?? item.userId,
    billingMode: item.billingMode ?? inferBillingMode(item.subscriptionType, item.autoRenew),
    usagePlatforms: item.usagePlatforms ?? [],
    primaryUseCases: item.primaryUseCases ?? []
  }));
  return store;
}

function inferBillingMode(subscriptionType: string, autoRenew: boolean): (typeof billingModes)[number] {
  if (!autoRenew) return "一次性付费";
  return subscriptionType === "年付" ? "每年自动扣款" : "每月自动扣款";
}

async function writeLocalStore(store: StoreShape) {
  await fs.mkdir(path.dirname(storePath), { recursive: true });
  await fs.writeFile(storePath, `${JSON.stringify(store, null, 2)}\n`, "utf8");
}

async function writeSupabaseStore(store: StoreShape) {
  const response = await fetch(`${supabaseUrl()}/rest/v1/app_state?on_conflict=id`, {
    method: "POST",
    headers: supabaseHeaders({
      "content-type": "application/json",
      prefer: "resolution=merge-duplicates,return=minimal"
    }),
    body: JSON.stringify({
      id: SUPABASE_APP_STATE_ID,
      data: store
    })
  });
  if (!response.ok) {
    throw new Error(`Supabase 数据库写入失败：${response.status} ${await response.text()}`);
  }
}

async function writeStore(store: StoreShape) {
  if (useSupabasePersistence()) {
    await writeSupabaseStore(store);
    return;
  }
  await writeLocalStore(store);
}

export async function getDeploymentHealth() {
  const mode = getDeployMode();
  const persistence = getPersistenceProvider();
  const checks = {
    supabaseUrl: Boolean(supabaseUrl()),
    supabaseServiceRoleKey: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
    databaseUrl: Boolean(process.env.DATABASE_URL),
    allowSaasLocalJson: allowSaasLocalJson(),
    paymentProofBucket: process.env.STORAGE_BUCKET_PAYMENT_PROOFS || "payment-proofs"
  };
  try {
    const store = await readStore();
    return {
      ok: !missingSaasPersistence(),
      mode,
      persistence,
      checks,
      users: store.users.length,
      updatedAt: new Date().toISOString()
    };
  } catch (error) {
    console.error("[health] persistence check failed", error);
    return {
      ok: false,
      mode,
      persistence,
      checks,
      error: error instanceof Error ? error.message : "未知错误",
      updatedAt: new Date().toISOString()
    };
  }
}

function passwordHash(password: string, salt = randomBytes(16).toString("hex")) {
  const hash = pbkdf2Sync(password, salt, 120_000, 32, "sha256").toString("hex");
  return { hash, salt };
}

function verifyPassword(password: string, user: PrivateUser) {
  if (!user.passwordHash || !user.passwordSalt) return false;
  const { hash } = passwordHash(password, user.passwordSalt);
  const left = Buffer.from(hash, "hex");
  const right = Buffer.from(user.passwordHash, "hex");
  return left.length === right.length && timingSafeEqual(left, right);
}

function cleanExpiredSessions(store: StoreShape) {
  const now = Date.now();
  store.sessions = store.sessions.filter((session) => new Date(session.expiresAt).getTime() > now);
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function sessionExpiry() {
  const date = new Date();
  date.setDate(date.getDate() + SESSION_TTL_DAYS);
  return date.toISOString();
}

function addPeriod(start: Date, cycle: string) {
  const end = new Date(start);
  if (cycle === "yearly") end.setFullYear(end.getFullYear() + 1);
  else if (cycle === "monthly") end.setMonth(end.getMonth() + 1);
  else if (cycle === "custom") end.setFullYear(end.getFullYear() + 10);
  else end.setFullYear(end.getFullYear() + 100);
  return end;
}

function getPlanByCode(store: StoreShape, code: PlanCode) {
  const plan = store.plans.find((item) => item.code === code);
  if (!plan) throw new Error("套餐不存在。");
  return plan;
}

function getPlanById(store: StoreShape, planId: string) {
  const plan = store.plans.find((item) => item.id === planId);
  if (!plan) throw new Error("套餐不存在。");
  return plan;
}

function ensureUserSubscription(store: StoreShape, userId: string) {
  const now = new Date();
  const existing = store.userSubscriptions.find(
    (item) =>
      item.userId === userId &&
      ["active", "trialing"].includes(item.status) &&
      new Date(item.currentPeriodEnd).getTime() >= now.getTime()
  );
  if (existing) return existing;

  const freePlan = getPlanByCode(store, "free");
  const timestamp = now.toISOString();
  const subscription: UserSubscription = {
    id: uid("user_sub"),
    userId,
    planId: freePlan.id,
    status: "active",
    startedAt: timestamp,
    currentPeriodStart: timestamp,
    currentPeriodEnd: addPeriod(now, "free").toISOString(),
    cancelAtPeriodEnd: false,
    source: "manual",
    createdAt: timestamp,
    updatedAt: timestamp
  };
  store.userSubscriptions.push(subscription);
  return subscription;
}

function ensureApiProviderSeeds(store: StoreShape, userId: string) {
  const hasSeeds = store.apiProviders.some((provider) => provider.ownerType === "user" && provider.ownerId === userId);
  if (hasSeeds) return;
  const now = new Date().toISOString();
  const seed = buildApiProviderSeed(userId, now);
  store.apiProviders.push(...seed.providers);
  store.modelAssets.push(...seed.models);
}

function visibleTeamIds(store: StoreShape, user: User) {
  return new Set(
    store.teamMembers
      .filter((member) => member.userId === user.id && member.status === "active")
      .map((member) => member.teamId)
  );
}

function canReadOwner(store: StoreShape, user: User, ownerType: OwnerType, ownerId: string) {
  if (getDeployMode() === "local") return true;
  if (ownerType === "user") return ownerId === user.id;
  return visibleTeamIds(store, user).has(ownerId);
}

function teamRoleForUser(store: StoreShape, user: User, teamId: string) {
  return store.teamMembers.find((member) => member.teamId === teamId && member.userId === user.id && member.status === "active")?.role;
}

function canManageAgentTool(store: StoreShape, user: User, tool: AgentTool) {
  if (getDeployMode() === "local") return true;
  if (tool.ownerType === "user") return tool.ownerId === user.id;
  const role = teamRoleForUser(store, user, tool.ownerId);
  if (role === "owner" || role === "admin") return true;
  if (role === "member") return tool.createdByUserId === user.id;
  return false;
}

function appendAudit(
  store: StoreShape,
  input: Omit<AuditLog, "id" | "createdAt" | "metadata"> & { metadata?: Record<string, unknown> }
) {
  store.auditLogs.push({
    id: uid("audit"),
    createdAt: new Date().toISOString(),
    ...input,
    metadata: input.metadata ?? {}
  });
}

function addNotification(
  store: StoreShape,
  input: Omit<Notification, "id" | "createdAt" | "isRead"> & { isRead?: boolean }
) {
  store.notifications.push({
    id: uid("notification"),
    createdAt: new Date().toISOString(),
    isRead: input.isRead ?? false,
    ...input
  });
}

function notifyAdmins(store: StoreShape, title: string, content: string) {
  store.users
    .filter((user) => ["admin", "super_admin"].includes(user.role ?? "user"))
    .forEach((user) => addNotification(store, { userId: user.id, title, content, type: "payment" }));
}

async function ensureLocalUser(store: StoreShape) {
  const email = "local@ai-cost.local";
  let user = store.users.find((item) => item.email === email);
  if (!user) {
    const now = new Date().toISOString();
    user = {
      id: "local-user",
      email,
      name: "本地用户",
      plan: "个人版",
      authProvider: "local",
      role: "super_admin",
      status: "active",
      createdAt: now,
      updatedAt: now
    };
    store.users.push(user);
    store.settings[user.id] = defaultSettings;
  }
  ensureUserSubscription(store, user.id);
  ensureApiProviderSeeds(store, user.id);
  if (!store.subscriptions.some((item) => item.userId === user.id)) {
    store.subscriptions.push(...demoSubscriptions(user.id).map((item) => ({
      ...item,
      ownerType: "user" as const,
      ownerId: user.id,
      createdByUserId: user.id
    })));
  }
  await writeStore(store);
  return user;
}

export async function registerUser(email: string, password: string, name?: string) {
  const store = await readStore();
  const normalized = normalizeEmail(email);
  if (!normalized.includes("@")) throw new Error("请输入有效邮箱。");
  if (password.length < 6) throw new Error("密码至少 6 位。");
  if (store.users.some((user) => user.email === normalized)) {
    throw new Error("该邮箱已注册。");
  }

  const { hash, salt } = passwordHash(password);
  const now = new Date().toISOString();
  const user: PrivateUser = {
    id: uid("user"),
    email: normalized,
    name: name?.trim() || normalized.split("@")[0],
    plan: "个人版",
    authProvider: "password",
    role: getDeployMode() === "local" && store.users.length === 0 ? "super_admin" : "user",
    status: "active",
    passwordHash: hash,
    passwordSalt: salt,
    createdAt: now,
    updatedAt: now
  };

  store.users.push(user);
  store.settings[user.id] = defaultSettings;
  ensureUserSubscription(store, user.id);
  ensureApiProviderSeeds(store, user.id);
  appendAudit(store, {
    userId: user.id,
    action: "user.register",
    resourceType: "user",
    resourceId: user.id
  });
  await writeStore(store);
  return publicUser(user);
}

async function ensureDemoUser(store: StoreShape) {
  const email = "demo@ai-cost.local";
  let user = store.users.find((item) => item.email === email);
  if (!user) {
    const { hash, salt } = passwordHash("demo123456");
    const now = new Date().toISOString();
    user = {
      id: "demo-user",
      email,
      name: "演示账号",
      plan: "个人版",
      authProvider: "demo",
      role: getDeployMode() === "local" ? "super_admin" : "user",
      status: "active",
      passwordHash: hash,
      passwordSalt: salt,
      createdAt: now,
      updatedAt: now
    };
    store.users.push(user);
    store.settings[user.id] = defaultSettings;
  }

  ensureUserSubscription(store, user.id);
  ensureApiProviderSeeds(store, user.id);
  if (!store.subscriptions.some((item) => item.userId === user.id)) {
    store.subscriptions.push(...demoSubscriptions(user.id).map((item) => ({
      ...item,
      ownerType: "user" as const,
      ownerId: user.id,
      createdByUserId: user.id
    })));
  }

  return user;
}

export async function loginUser(email: string, password: string, demo = false) {
  if (demo && getDeployMode() === "saas" && process.env.ENABLE_DEMO_LOGIN !== "true") {
    throw new Error("SaaS 模式未启用演示账号登录。");
  }
  const store = await readStore();
  cleanExpiredSessions(store);

  const user = demo
    ? await ensureDemoUser(store)
    : store.users.find((item) => item.email === normalizeEmail(email));

  if (!user || (!demo && !verifyPassword(password, user))) {
    throw new Error("邮箱或密码不正确。");
  }

  const session: Session = {
    id: randomBytes(32).toString("hex"),
    userId: user.id,
    expiresAt: sessionExpiry(),
    createdAt: new Date().toISOString()
  };
  user.lastLoginAt = session.createdAt;
  user.updatedAt = session.createdAt;
  ensureUserSubscription(store, user.id);
  ensureApiProviderSeeds(store, user.id);
  store.sessions.push(session);
  appendAudit(store, {
    userId: user.id,
    action: "auth.login",
    resourceType: "session",
    resourceId: session.id
  });
  await writeStore(store);
  return { user: publicUser(user), session };
}

export async function logoutSession(sessionId: string) {
  const store = await readStore();
  store.sessions = store.sessions.filter((session) => session.id !== sessionId);
  await writeStore(store);
}

export async function getSessionUser(sessionId?: string): Promise<User | null> {
  const store = await readStore();
  if (getDeployMode() === "local" && !sessionId) {
    return publicUser(await ensureLocalUser(store));
  }
  if (!sessionId) return null;
  cleanExpiredSessions(store);
  const session = store.sessions.find((item) => item.id === sessionId);
  const user = session ? store.users.find((item) => item.id === session.userId) : undefined;
  if (!user) {
    await writeStore(store);
    return null;
  }
  await writeStore(store);
  return publicUser(user);
}

export async function requireUser(sessionId?: string) {
  const user = await getSessionUser(sessionId);
  if (!user) throw new Error("未登录或登录已过期。");
  return user;
}

export async function getSettings(userId: string) {
  const store = await readStore();
  return store.settings[userId] ?? defaultSettings;
}

export async function getAccountState(userId: string) {
  const store = await readStore();
  const subscription = ensureUserSubscription(store, userId);
  ensureApiProviderSeeds(store, userId);
  const plan = getPlanById(store, subscription.planId);
  await writeStore(store);
  return {
    deployMode: getDeployMode(),
    plan,
    userSubscription: subscription,
    entitlements: plan
  };
}

export async function listPlans() {
  const store = await readStore();
  return store.plans;
}

export async function listUsersForAdmin(user: User) {
  assertAdmin(user);
  const store = await readStore();
  return store.users.map(publicUser).sort((a, b) => a.email.localeCompare(b.email));
}

export async function assertCanCreateSubscription(userId: string) {
  if (getDeployMode() === "local") return;
  const store = await readStore();
  const userSubscription = ensureUserSubscription(store, userId);
  const plan = getPlanById(store, userSubscription.planId);
  const subscriptionCount = store.subscriptions.filter((item) => item.userId === userId && item.ownerType !== "team").length;
  const agentToolCount = store.agentTools.filter((item) => !item.deletedAt && item.ownerType === "user" && item.ownerId === userId).length;
  const ownedCount = subscriptionCount + agentToolCount;
  if (plan.maxAiTools !== "unlimited" && ownedCount >= plan.maxAiTools) {
    throw new Error("FREE_TOOL_LIMIT_REACHED");
  }
}

export async function assertFeature(userId: string, feature: "export" | "ai_report" | "team" | "api_usage_sync") {
  if (getDeployMode() === "local") return;
  const store = await readStore();
  const userSubscription = ensureUserSubscription(store, userId);
  const plan = getPlanById(store, userSubscription.planId);
  const allowed =
    feature === "export"
      ? plan.allowExport
      : feature === "ai_report"
        ? plan.allowAiReport
        : feature === "team"
          ? plan.allowTeam
          : plan.allowApiUsageSync;
  if (!allowed) throw new Error("FEATURE_REQUIRES_UPGRADE");
}

export async function updateSettings(userId: string, settings: AppSettings) {
  const store = await readStore();
  store.settings[userId] = settings;
  await writeStore(store);
  return settings;
}

export async function listSubscriptions(userId: string) {
  const store = await readStore();
  return store.subscriptions
    .filter((item) => item.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function buildSubscription(userId: string, input: SubscriptionInput, existing?: AISubscription) {
  const parsedInput = subscriptionSchema.parse(input);
  const parsed = {
    ...parsedInput,
    autoRenew: parsedInput.billingMode !== "一次性付费"
  };
  const now = new Date().toISOString();
  const base: AISubscription = existing ?? {
    id: uid("sub"),
    userId,
    ownerType: "user",
    ownerId: userId,
    createdByUserId: userId,
    createdAt: now,
    updatedAt: now,
    ...parsed,
    bills: [],
    usageLogs: []
  };

  return {
    ...base,
    ...parsed,
    userId,
    ownerType: existing?.ownerType ?? "user",
    ownerId: existing?.ownerId ?? userId,
    createdByUserId: existing?.createdByUserId ?? userId,
    updatedAt: now,
    bills: parsed.bills.map((bill) => ({ ...bill, id: bill.id ?? uid("bill") })),
    usageLogs: parsed.usageLogs.map((log) => ({ ...log, id: log.id ?? uid("usage") }))
  };
}

export async function createSubscription(userId: string, input: SubscriptionInput) {
  await assertCanCreateSubscription(userId);
  const store = await readStore();
  const subscription = buildSubscription(userId, input);
  store.subscriptions.push(subscription);
  appendAudit(store, {
    userId,
    action: "ai_tool.create",
    resourceType: "ai_subscription",
    resourceId: subscription.id
  });
  await writeStore(store);
  return subscription;
}

export async function updateSubscription(userId: string, id: string, input: SubscriptionInput) {
  const store = await readStore();
  const index = store.subscriptions.findIndex((item) => item.id === id && item.userId === userId);
  if (index < 0) throw new Error("订阅不存在。");
  const updated = buildSubscription(userId, input, store.subscriptions[index]);
  store.subscriptions[index] = updated;
  appendAudit(store, {
    userId,
    action: "ai_tool.update",
    resourceType: "ai_subscription",
    resourceId: id
  });
  await writeStore(store);
  return updated;
}

export async function deleteSubscription(userId: string, id: string) {
  const store = await readStore();
  const before = store.subscriptions.length;
  store.subscriptions = store.subscriptions.filter((item) => !(item.id === id && item.userId === userId));
  if (store.subscriptions.length === before) throw new Error("订阅不存在。");
  appendAudit(store, {
    userId,
    action: "ai_tool.delete",
    resourceType: "ai_subscription",
    resourceId: id
  });
  await writeStore(store);
}

export async function importSubscriptions(userId: string, inputs: SubscriptionInput[]) {
  const store = await readStore();
  if (getDeployMode() !== "local") {
    const userSubscription = ensureUserSubscription(store, userId);
    const plan = getPlanById(store, userSubscription.planId);
    const subscriptionCount = store.subscriptions.filter((item) => item.userId === userId && item.ownerType !== "team").length;
    const agentToolCount = store.agentTools.filter((item) => !item.deletedAt && item.ownerType === "user" && item.ownerId === userId).length;
    const ownedCount = subscriptionCount + agentToolCount;
    if (plan.maxAiTools !== "unlimited" && ownedCount + inputs.length > plan.maxAiTools) {
      throw new Error("FREE_TOOL_LIMIT_REACHED");
    }
  }
  const items = inputs.map((input) => buildSubscription(userId, input));
  store.subscriptions.push(...items);
  await writeStore(store);
  return items;
}

function buildAgentTool(user: User, input: AgentToolInput, existing?: AgentTool) {
  const parsed = agentToolSchema.parse(input);
  const now = new Date().toISOString();
  const ownerType = existing?.ownerType ?? parsed.ownerType ?? "user";
  const ownerId = existing?.ownerId ?? parsed.ownerId ?? user.id;
  const base: AgentTool = existing ?? {
    id: uid("agent_tool"),
    ownerType,
    ownerId,
    createdByUserId: user.id,
    createdAt: now,
    updatedAt: now,
    name: parsed.name,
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
    notes: ""
  };

  return {
    ...base,
    ...parsed,
    ownerType,
    ownerId,
    createdByUserId: existing?.createdByUserId ?? user.id,
    tags: parsed.tags.map((tag) => tag.trim()).filter(Boolean),
    useCaseIds: parsed.useCaseIds.filter(Boolean),
    suitableTasks: parsed.suitableTasks.map((task) => task.trim()).filter(Boolean),
    unsuitableTasks: parsed.unsuitableTasks.map((task) => task.trim()).filter(Boolean),
    replacementToolIds: parsed.replacementToolIds.filter(Boolean),
    linkedSubscriptionId: parsed.linkedSubscriptionId || undefined,
    deletedAt: existing?.deletedAt,
    updatedAt: now
  };
}

async function assertCanCreateAgentTool(store: StoreShape, user: User, ownerType: OwnerType, ownerId: string) {
  if (getDeployMode() === "local") return;
  if (!canReadOwner(store, user, ownerType, ownerId)) throw new Error("无权在该空间创建工具。");
  if (ownerType === "team") {
    const role = teamRoleForUser(store, user, ownerId);
    if (!["owner", "admin", "member"].includes(role ?? "")) throw new Error("无权在团队工具库新增工具。");
    return;
  }
  const userSubscription = ensureUserSubscription(store, user.id);
  const plan = getPlanById(store, userSubscription.planId);
  const subscriptionCount = store.subscriptions.filter((item) => item.userId === user.id && item.ownerType !== "team").length;
  const agentToolCount = store.agentTools.filter((item) => !item.deletedAt && item.ownerType === "user" && item.ownerId === user.id).length;
  if (plan.maxAiTools !== "unlimited" && subscriptionCount + agentToolCount >= plan.maxAiTools) {
    throw new Error("FREE_TOOL_LIMIT_REACHED");
  }
}

function visibleAgentTools(store: StoreShape, user: User) {
  return store.agentTools
    .filter((tool) => !tool.deletedAt)
    .filter((tool) => canReadOwner(store, user, tool.ownerType, tool.ownerId))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

function visibleApiProviders(store: StoreShape, user: User) {
  return store.apiProviders
    .filter((provider) => canReadOwner(store, user, provider.ownerType, provider.ownerId))
    .sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
}

function visibleModelAssets(store: StoreShape, providers: ApiProvider[]) {
  const providerIds = new Set(providers.map((provider) => provider.id));
  return store.modelAssets
    .filter((model) => providerIds.has(model.apiProviderId))
    .sort((a, b) => a.name.localeCompare(b.name, "zh-CN"));
}

export async function getAgentToolWorkspace(user: User): Promise<{
  agentTools: AgentTool[];
  toolUseCases: StoreShape["toolUseCases"];
  apiProviders: ApiProvider[];
  modelAssets: ModelAsset[];
  subscriptions: AISubscription[];
  settings: AppSettings;
}> {
  const store = await readStore();
  ensureUserSubscription(store, user.id);
  ensureApiProviderSeeds(store, user.id);
  const apiProviders = visibleApiProviders(store, user);
  const modelAssets = visibleModelAssets(store, apiProviders);
  await writeStore(store);
  return {
    agentTools: visibleAgentTools(store, user),
    toolUseCases: store.toolUseCases,
    apiProviders,
    modelAssets,
    subscriptions: store.subscriptions.filter((item) => canReadOwner(store, user, item.ownerType ?? "user", item.ownerId ?? item.userId)),
    settings: store.settings[user.id] ?? defaultSettings
  };
}

export async function getAgentTool(user: User, id: string) {
  const store = await readStore();
  ensureApiProviderSeeds(store, user.id);
  const tool = store.agentTools.find((item) => item.id === id && !item.deletedAt);
  if (!tool || !canReadOwner(store, user, tool.ownerType, tool.ownerId)) throw new Error("工具不存在或无权访问。");
  const apiProviders = visibleApiProviders(store, user);
  const modelAssets = visibleModelAssets(store, apiProviders);
  await writeStore(store);
  return {
    agentTool: tool,
    agentTools: visibleAgentTools(store, user),
    toolUseCases: store.toolUseCases,
    apiProviders,
    modelAssets,
    subscriptions: store.subscriptions.filter((item) => canReadOwner(store, user, item.ownerType ?? "user", item.ownerId ?? item.userId)),
    settings: store.settings[user.id] ?? defaultSettings
  };
}

export async function createAgentTool(user: User, input: AgentToolInput) {
  const store = await readStore();
  ensureApiProviderSeeds(store, user.id);
  const ownerType = input.ownerType ?? "user";
  const ownerId = input.ownerId ?? user.id;
  await assertCanCreateAgentTool(store, user, ownerType, ownerId);
  const agentTool = buildAgentTool(user, { ...input, ownerType, ownerId });
  store.agentTools.push(agentTool);
  appendAudit(store, {
    userId: user.id,
    teamId: ownerType === "team" ? ownerId : undefined,
    action: "agent_tool.create",
    resourceType: "agent_tool",
    resourceId: agentTool.id
  });
  await writeStore(store);
  return agentTool;
}

export async function updateAgentTool(user: User, id: string, input: AgentToolInput) {
  const store = await readStore();
  const index = store.agentTools.findIndex((item) => item.id === id && !item.deletedAt);
  if (index < 0) throw new Error("工具不存在。");
  const current = store.agentTools[index];
  if (!canManageAgentTool(store, user, current)) throw new Error("无权编辑该工具。");
  const updated = buildAgentTool(user, input, current);
  store.agentTools[index] = updated;
  appendAudit(store, {
    userId: user.id,
    teamId: updated.ownerType === "team" ? updated.ownerId : undefined,
    action: "agent_tool.update",
    resourceType: "agent_tool",
    resourceId: updated.id
  });
  await writeStore(store);
  return updated;
}

export async function deleteAgentTool(user: User, id: string) {
  const store = await readStore();
  const tool = store.agentTools.find((item) => item.id === id && !item.deletedAt);
  if (!tool) throw new Error("工具不存在。");
  if (!canManageAgentTool(store, user, tool)) throw new Error("无权删除该工具。");
  tool.deletedAt = new Date().toISOString();
  tool.updatedAt = tool.deletedAt;
  appendAudit(store, {
    userId: user.id,
    teamId: tool.ownerType === "team" ? tool.ownerId : undefined,
    action: "agent_tool.delete",
    resourceType: "agent_tool",
    resourceId: tool.id
  });
  await writeStore(store);
}

function assertAdmin(user: User) {
  if (getDeployMode() === "local") return;
  if (!["admin", "super_admin"].includes(user.role ?? "user")) {
    throw new Error("需要管理员权限。");
  }
}

function orderExpiry() {
  const date = new Date();
  date.setDate(date.getDate() + 2);
  return date.toISOString();
}

function orderNo() {
  const stamp = new Date().toISOString().replace(/\D/g, "").slice(0, 14);
  return `AIC${stamp}${randomBytes(3).toString("hex").toUpperCase()}`;
}

export async function createOrder(userId: string, planCode: PlanCode, provider: PaymentProvider = "manual") {
  if (getDeployMode() === "local") throw new Error("本地模式不启用订单和支付系统。");
  const store = await readStore();
  const plan = getPlanByCode(store, planCode);
  if (plan.code === "free") throw new Error("免费版无需创建订单。");
  if (plan.price === "custom") throw new Error("企业版请通过预约诊断或联系管理员开通。");
  const now = new Date().toISOString();
  const order: Order = {
    id: uid("order"),
    orderNo: orderNo(),
    userId,
    planId: plan.id,
    amount: plan.price,
    currency: plan.currency,
    status: "pending_payment",
    paymentProvider: provider,
    paymentMethod: "",
    expiredAt: orderExpiry(),
    metadata: { planCode: plan.code },
    createdAt: now,
    updatedAt: now
  };
  store.orders.push(order);
  appendAudit(store, {
    userId,
    action: "order.create",
    resourceType: "order",
    resourceId: order.id,
    metadata: { planCode: plan.code, provider }
  });
  await writeStore(store);
  return { order, plan };
}

function validManualPaymentMethod(value: string): ManualPaymentMethod {
  return manualPaymentMethods.includes(value as ManualPaymentMethod) ? (value as ManualPaymentMethod) : "other";
}

function proofFileName(proofImageUrl: string) {
  return path.basename(proofImageUrl.split("?")[0] ?? "");
}

function latestProof(store: StoreShape, orderId: string) {
  return store.paymentProofs
    .filter((proof) => proof.orderId === orderId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
}

function orderWithRelations(store: StoreShape, order: Order) {
  const paymentProofs = store.paymentProofs
    .filter((proof) => proof.orderId === order.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return {
    ...order,
    plan: getPlanById(store, order.planId),
    user: store.users.find((item) => item.id === order.userId),
    paymentProofs,
    latestPaymentProof: paymentProofs[0]
  };
}

export async function getPaymentSettings() {
  const store = await readStore();
  return store.paymentSettings ?? defaultPaymentSettings();
}

export async function getOrderDetails(user: User, orderId: string) {
  const store = await readStore();
  const order = store.orders.find((item) => item.id === orderId);
  if (!order) throw new Error("订单不存在。");
  const isAdmin = ["admin", "super_admin"].includes(user.role ?? "user");
  if (getDeployMode() !== "local" && order.userId !== user.id && !isAdmin) {
    throw new Error("无权查看该订单。");
  }
  return {
    order: orderWithRelations(store, order),
    paymentSettings: store.paymentSettings ?? defaultPaymentSettings()
  };
}

export async function canViewUploadFile(user: User, file: string) {
  const ownerScoped =
    file.startsWith("payment_proof_") ||
    file.startsWith("invoice_") ||
    file.startsWith("avatar_");
  if (!ownerScoped) return true;
  const store = await readStore();
  if (getDeployMode() === "local" || ["admin", "super_admin"].includes(user.role ?? "user")) return true;
  const ownerPart = user.id.replace(/[^a-zA-Z0-9_-]/g, "");
  if (file.startsWith(`payment_proof_${ownerPart}_`) || file.startsWith(`invoice_${ownerPart}_`) || file.startsWith(`avatar_${ownerPart}_`)) {
    return true;
  }
  return store.paymentProofs.some((proof) => {
    const order = store.orders.find((item) => item.id === proof.orderId);
    return proofFileName(proof.proofImageUrl) === file && order?.userId === user.id;
  });
}

export async function submitManualPayment(
  userId: string,
  input: {
    orderId: string;
    amountPaid: number;
    paymentMethod: string;
    payerName?: string;
    payerAccount?: string;
    paidAtUserInput?: string;
    proofImageUrl: string;
    note?: string;
  }
) {
  const store = await readStore();
  const order = store.orders.find((item) => item.id === input.orderId && item.userId === userId);
  if (!order) throw new Error("订单不存在。");
  if (order.status === "paid") throw new Error("已支付订单不能重复提交凭证。");
  if (!["pending_payment", "pending_review", "rejected"].includes(order.status)) {
    throw new Error("当前订单状态不能提交凭证。");
  }
  const amountPaid = Number(input.amountPaid);
  if (!Number.isFinite(amountPaid) || amountPaid <= 0) throw new Error("请填写有效实付金额。");
  if (!input.proofImageUrl?.trim()) throw new Error("请上传付款截图。");
  const submittedProofFile = proofFileName(input.proofImageUrl);
  const ownerPart = userId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!submittedProofFile.startsWith(`payment_proof_${ownerPart}_`)) {
    throw new Error("付款凭证必须由当前账号上传。");
  }
  if (!(await uploadExists(submittedProofFile, "payment_proof"))) {
    throw new Error("付款凭证文件不存在，请重新上传。");
  }
  const now = new Date().toISOString();
  store.paymentProofs
    .filter((proof) => proof.orderId === order.id && proof.status === "submitted")
    .forEach((proof) => {
      proof.status = "rejected";
      proof.rejectReason = "用户重新提交付款凭证，以最新凭证为准。";
      proof.updatedAt = now;
    });
  const proof: PaymentProof = {
    id: uid("proof"),
    orderId: order.id,
    userId,
    amountPaid,
    paymentMethod: validManualPaymentMethod(input.paymentMethod),
    payerName: input.payerName?.trim() ?? "",
    payerAccount: input.payerAccount?.trim() ?? "",
    paidAtUserInput: input.paidAtUserInput || now.slice(0, 16),
    proofImageUrl: input.proofImageUrl.trim(),
    note: input.note?.trim() ?? "",
    status: "submitted",
    createdAt: now,
    updatedAt: now
  };
  store.paymentProofs.push(proof);
  order.status = "pending_review";
  order.paymentMethod = proof.paymentMethod;
  order.proofUrl = proof.proofImageUrl;
  order.rejectReason = undefined;
  order.reviewedAt = undefined;
  order.reviewedByAdminId = undefined;
  order.updatedAt = now;
  store.paymentTransactions.push({
    id: uid("pay_txn"),
    orderId: order.id,
    userId,
    provider: "manual",
    amount: amountPaid,
    currency: order.currency,
    status: "pending_review",
    rawCallback: { proofId: proof.id, proofImageUrl: proof.proofImageUrl, payerName: proof.payerName },
    createdAt: now
  });
  addNotification(store, {
    userId,
    title: "付款凭证已提交",
    content: "付款凭证已提交，管理员审核通过后将自动开通会员权限。",
    type: "payment"
  });
  notifyAdmins(store, "新订单待审核", `订单 ${order.orderNo} 已提交付款凭证，请尽快审核。`);
  appendAudit(store, {
    userId,
    action: "payment.manual_submit",
    resourceType: "order",
    resourceId: order.id,
    metadata: { proofId: proof.id, amountPaid }
  });
  await writeStore(store);
  return { order: orderWithRelations(store, order), proof };
}

function activateUserPlan(
  store: StoreShape,
  userId: string,
  planId: string,
  source: UserSubscription["source"] = "manual",
  customPeriodEnd?: string
) {
  const plan = getPlanById(store, planId);
  const now = new Date();
  const timestamp = now.toISOString();
  const current = store.userSubscriptions
    .filter((item) => item.userId === userId && ["active", "trialing", "past_due"].includes(item.status))
    .sort((a, b) => b.currentPeriodEnd.localeCompare(a.currentPeriodEnd))[0];
  const currentPlan = current ? getPlanById(store, current.planId) : undefined;
  const currentEnd = current ? new Date(current.currentPeriodEnd) : undefined;
  const base = currentPlan?.code !== "free" && currentEnd && currentEnd.getTime() > now.getTime() ? currentEnd : now;
  const periodEnd = customPeriodEnd ? new Date(customPeriodEnd) : addPeriod(base, plan.billingCycle);
  if (Number.isNaN(periodEnd.getTime())) throw new Error("会员到期时间无效。");
  if (current) {
    current.planId = planId;
    current.status = "active";
    current.currentPeriodStart = timestamp;
    current.currentPeriodEnd = periodEnd.toISOString();
    current.cancelAtPeriodEnd = false;
    current.canceledAt = undefined;
    current.source = source;
    current.updatedAt = timestamp;
    return current;
  }
  const subscription: UserSubscription = {
    id: uid("user_sub"),
    userId,
    planId,
    status: "active",
    startedAt: timestamp,
    currentPeriodStart: timestamp,
    currentPeriodEnd: periodEnd.toISOString(),
    cancelAtPeriodEnd: false,
    source,
    createdAt: timestamp,
    updatedAt: timestamp
  };
  store.userSubscriptions.push(subscription);
  return subscription;
}

export async function reviewOrder(
  adminUser: User,
  orderId: string,
  decision: "approve" | "reject",
  note = "",
  customPeriodEnd?: string
) {
  assertAdmin(adminUser);
  const store = await readStore();
  const order = store.orders.find((item) => item.id === orderId);
  if (!order) throw new Error("订单不存在。");
  if (order.status === "paid") {
    return orderWithRelations(store, order);
  }
  if (order.status !== "pending_review") throw new Error("只有待审核订单可以审核。");
  const proof = latestProof(store, order.id);
  if (!proof || proof.status !== "submitted") throw new Error("该订单没有待审核付款凭证。");
  const now = new Date().toISOString();
  order.reviewNote = note;
  order.reviewedAt = now;
  order.reviewedByAdminId = adminUser.id;
  order.updatedAt = now;
  proof.reviewedAt = now;
  proof.reviewedByAdminId = adminUser.id;
  proof.updatedAt = now;
  if (decision === "approve") {
    proof.status = "approved";
    order.status = "paid";
    order.paidAt = now;
    order.transactionId = order.transactionId || `manual-${order.orderNo}`;
    const subscription = activateUserPlan(store, order.userId, order.planId, "admin", customPeriodEnd);
    addNotification(store, {
      userId: order.userId,
      title: "会员已开通",
      content: `订单 ${order.orderNo} 已审核通过，会员权限已自动开通。`,
      type: "subscription"
    });
    appendAudit(store, {
      userId: adminUser.id,
      action: "admin.order.approve",
      resourceType: "order",
      resourceId: order.id,
      metadata: { targetUserId: order.userId, subscriptionId: subscription.id, proofId: proof.id }
    });
  } else {
    proof.status = "rejected";
    proof.rejectReason = note || "付款信息无法核对。";
    order.status = "rejected";
    order.rejectReason = proof.rejectReason;
    addNotification(store, {
      userId: order.userId,
      title: "付款凭证审核未通过",
      content: `付款凭证审核未通过，原因：${proof.rejectReason}。请核对付款金额、付款时间和截图后重新提交。`,
      type: "payment"
    });
    appendAudit(store, {
      userId: adminUser.id,
      action: "admin.order.reject",
      resourceType: "order",
      resourceId: order.id,
      metadata: { targetUserId: order.userId, note, proofId: proof.id }
    });
  }
  await writeStore(store);
  return orderWithRelations(store, order);
}

export async function listOrders(user: User, scope: "self" | "admin" = "self", status?: Order["status"] | "all") {
  const store = await readStore();
  let orders = scope === "admin"
    ? (assertAdmin(user), store.orders)
    : store.orders.filter((item) => item.userId === user.id);
  if (status && status !== "all") orders = orders.filter((item) => item.status === status);
  return orders
    .map((order) => orderWithRelations(store, order))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function manualOpenSubscription(
  adminUser: User,
  input: { userId: string; planId: string; startAt?: string; endAt: string; note?: string }
) {
  assertAdmin(adminUser);
  const store = await readStore();
  if (!store.users.some((user) => user.id === input.userId)) throw new Error("用户不存在。");
  getPlanById(store, input.planId);
  const subscription = activateUserPlan(store, input.userId, input.planId, "admin", input.endAt);
  if (input.startAt) {
    const startAt = new Date(input.startAt);
    if (Number.isNaN(startAt.getTime())) throw new Error("会员开始时间无效。");
    subscription.currentPeriodStart = startAt.toISOString();
    subscription.startedAt = subscription.startedAt || startAt.toISOString();
  }
  addNotification(store, {
    userId: input.userId,
    title: "会员已手动开通",
    content: input.note || "管理员已为你手动开通会员权限。",
    type: "subscription"
  });
  appendAudit(store, {
    userId: adminUser.id,
    action: "admin.subscription.manual_open",
    resourceType: "user_subscription",
    resourceId: subscription.id,
    metadata: { targetUserId: input.userId, planId: input.planId, note: input.note ?? "" }
  });
  await writeStore(store);
  return subscription;
}

function addRedemptionDuration(start: Date, duration: RedemptionDuration) {
  const end = new Date(start);
  if (duration === "one_month") end.setMonth(end.getMonth() + 1);
  else if (duration === "one_quarter") end.setMonth(end.getMonth() + 3);
  else if (duration === "half_year") end.setMonth(end.getMonth() + 6);
  else end.setFullYear(end.getFullYear() + 1);
  return end;
}

function redemptionDurationLabel(duration: RedemptionDuration) {
  if (duration === "one_month") return "1 个月";
  if (duration === "one_quarter") return "1 季度";
  if (duration === "half_year") return "半年";
  return "1 年";
}

export async function redeemMembershipCode(userId: string, rawCode: string) {
  const codeText = rawCode.trim().toUpperCase();
  if (!codeText) throw new Error("请输入兑换码。");
  const store = await readStore();
  const code = store.redemptionCodes.find((item) => item.code.toUpperCase() === codeText);
  if (!code || code.status !== "active") throw new Error("兑换码无效或已停用。");
  if (code.expiresAt && new Date(code.expiresAt).getTime() < Date.now()) {
    code.status = "expired";
    code.updatedAt = new Date().toISOString();
    await writeStore(store);
    throw new Error("兑换码已过期。");
  }
  if (code.redeemedCount >= code.maxRedemptions) throw new Error("兑换码已被使用完。");
  if (store.redemptionRecords.some((record) => record.codeId === code.id && record.userId === userId)) {
    throw new Error("你已经使用过该兑换码。");
  }

  const now = new Date();
  const active = ensureUserSubscription(store, userId);
  const activePlan = getPlanById(store, active.planId);
  const activeEnd = new Date(active.currentPeriodEnd);
  const base = activePlan.code !== "free" && activeEnd.getTime() > now.getTime() ? activeEnd : now;
  const periodEnd = addRedemptionDuration(base, code.duration);
  const subscription = activateUserPlan(store, userId, code.planId, "redemption", periodEnd.toISOString());
  code.redeemedCount += 1;
  code.updatedAt = now.toISOString();
  store.redemptionRecords.push({
    id: uid("redeem_record"),
    codeId: code.id,
    userId,
    userSubscriptionId: subscription.id,
    redeemedAt: now.toISOString()
  });
  const plan = getPlanById(store, code.planId);
  addNotification(store, {
    userId,
    title: "兑换码已生效",
    content: `已为你开通 ${plan.name}，有效期增加 ${redemptionDurationLabel(code.duration)}。`,
    type: "subscription"
  });
  appendAudit(store, {
    userId,
    action: "redemption.redeem",
    resourceType: "redemption_code",
    resourceId: code.id,
    metadata: { planId: code.planId, duration: code.duration }
  });
  await writeStore(store);
  return { subscription, plan, duration: code.duration, currentPeriodEnd: subscription.currentPeriodEnd };
}

export async function listPaymentTransactions(user: User) {
  const store = await readStore();
  return store.paymentTransactions
    .filter((item) => item.userId === user.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createEnterpriseLead(input: Partial<EnterpriseLead>) {
  const store = await readStore();
  const now = new Date().toISOString();
  const lead: EnterpriseLead = {
    id: uid("lead"),
    companyName: input.companyName?.trim() || "",
    contactName: input.contactName?.trim() || "",
    phone: input.phone?.trim() || "",
    wechat: input.wechat?.trim() || "",
    email: input.email?.trim() || "",
    teamSize: input.teamSize?.trim() || "",
    aiToolCount: input.aiToolCount?.trim() || "",
    monthlyAiBudget: input.monthlyAiBudget?.trim() || "",
    needs: input.needs?.trim() || "",
    status: input.status ?? "new",
    createdAt: now,
    updatedAt: now
  };
  if (!lead.companyName || !lead.contactName) throw new Error("请填写企业名称和联系人。");
  store.enterpriseLeads.push(lead);
  await writeStore(store);
  return lead;
}

export async function listEnterpriseLeads(user: User) {
  assertAdmin(user);
  const store = await readStore();
  return [...store.enterpriseLeads].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateEnterpriseLeadStatus(user: User, id: string, status: EnterpriseLead["status"]) {
  assertAdmin(user);
  const store = await readStore();
  const lead = store.enterpriseLeads.find((item) => item.id === id);
  if (!lead) throw new Error("线索不存在。");
  lead.status = status;
  lead.updatedAt = new Date().toISOString();
  await writeStore(store);
  return lead;
}

export async function generateDueReminders(userId: string) {
  const store = await readStore();
  const now = new Date();
  const subscriptions = store.subscriptions.filter((item) => item.userId === userId && item.expiryDate);
  subscriptions.forEach((item) => {
    [7, 3, 0].forEach((day) => {
      const expiry = new Date(`${item.expiryDate}T09:00:00`);
      const remindAt = new Date(expiry);
      remindAt.setDate(expiry.getDate() - day);
      if (remindAt.getTime() < now.getTime() - 86_400_000) return;
      const key = `${item.id}:expiry:${day}:in_app`;
      const exists = store.reminders.some(
        (reminder) => (reminder as Reminder & { metadataKey?: string }).metadataKey === key
      );
      if (exists) return;
      store.reminders.push({
        id: uid("reminder"),
        ownerType: "user",
        ownerId: userId,
        aiToolId: item.id,
        reminderType: "expiry",
        remindAt: remindAt.toISOString(),
        channel: "in_app",
        status: "pending",
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
        metadataKey: key
      } as Reminder & { metadataKey: string });
    });
  });
  await writeStore(store);
  return store.reminders.filter((item) => item.ownerId === userId);
}

export async function listWishes() {
  const store = await readStore();
  return [...store.wishes].sort((a, b) => {
    const likes = b.likes - a.likes;
    if (likes !== 0) return likes;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export async function createWish(user: User, input: { title?: string; description?: string }) {
  const title = input.title?.trim();
  if (!title) throw new Error("请填写想实现的功能。");

  const store = await readStore();
  const now = new Date().toISOString();
  const wish = {
    id: uid("wish"),
    userId: user.id,
    authorName: user.name,
    title,
    description: input.description?.trim() ?? "",
    status: "收集中" as const,
    likes: 0,
    likedBy: [],
    createdAt: now,
    updatedAt: now
  };
  store.wishes.push(wish);
  await writeStore(store);
  return wish;
}

export async function toggleWishLike(userId: string, wishId: string) {
  const store = await readStore();
  const wish = store.wishes.find((item) => item.id === wishId);
  if (!wish) throw new Error("愿望不存在。");

  const liked = wish.likedBy.includes(userId);
  wish.likedBy = liked ? wish.likedBy.filter((id) => id !== userId) : [...wish.likedBy, userId];
  wish.likes = wish.likedBy.length;
  wish.updatedAt = new Date().toISOString();
  await writeStore(store);
  return wish;
}

export function anonymizedStoreFingerprint() {
  return createHash("sha256").update(storePath).digest("hex").slice(0, 12);
}
