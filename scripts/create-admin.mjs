import { pbkdf2Sync, randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";

const cwd = process.cwd();
loadEnv(".env");
loadEnv(".env.local");
const dataDir = process.env.AI_COST_DATA_DIR || path.join(cwd, ".data");
const storePath = process.env.AI_COST_STORE_PATH || path.join(dataDir, "ai-cost-housekeeper.json");

function loadEnv(file) {
  const target = path.join(cwd, file);
  if (!existsSync(target)) return;
  const lines = readFileSync(target, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#") || !trimmed.includes("=")) continue;
    const [key, ...valueParts] = trimmed.split("=");
    if (!process.env[key]) process.env[key] = valueParts.join("=").trim();
  }
}

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${randomBytes(6).toString("hex")}`;
}

function passwordHash(password, salt = randomBytes(16).toString("hex")) {
  const hash = pbkdf2Sync(password, salt, 120_000, 32, "sha256").toString("hex");
  return { hash, salt };
}

function defaultSettings() {
  return {
    baseCurrency: "CNY",
    monthlyBudget: 3000,
    rates: { CNY: 1, USD: 7.2, HKD: 0.92, EUR: 7.8, JPY: 0.05 },
    reminderEmailEnabled: true,
    enterpriseBotReserved: true,
    lowBalanceDefault: 50
  };
}

function freePlan() {
  const now = "2026-05-18T00:00:00.000Z";
  return {
    id: "plan-free",
    code: "free",
    name: "免费版 Free",
    price: 0,
    currency: "CNY",
    billingCycle: "free",
    maxAiTools: 5,
    maxReminders: 3,
    maxTeamMembers: 1,
    allowExport: false,
    allowAiReport: false,
    allowTeam: false,
    allowApiUsageSync: false,
    allowBrowserExtension: false,
    allowInvoiceArchive: false,
    createdAt: now,
    updatedAt: now
  };
}

function emptyStore() {
  return {
    users: [],
    sessions: [],
    subscriptions: [],
    settings: {},
    wishes: [],
    plans: [freePlan()],
    userSubscriptions: [],
    orders: [],
    paymentProofs: [],
    paymentTransactions: [],
    notifications: [],
    paymentSettings: undefined,
    redemptionCodes: [],
    redemptionRecords: [],
    teams: [],
    teamMembers: [],
    reminders: [],
    auditLogs: [],
    enterpriseLeads: []
  };
}

async function readStore() {
  if (useSupabasePersistence()) return readSupabaseStore();
  if (process.env.DEPLOY_MODE === "saas" && !allowSaasLocalJson()) {
    throw new Error("SaaS 模式创建管理员前必须配置 Supabase/PostgreSQL，或显式设置 ALLOW_SAAS_LOCAL_JSON=true。");
  }
  if (!existsSync(storePath)) return emptyStore();
  const raw = (await readFile(storePath, "utf8")).trim();
  return raw ? JSON.parse(raw) : emptyStore();
}

async function writeStore(store) {
  if (useSupabasePersistence()) {
    await writeSupabaseStore(store);
    return;
  }
  if (process.env.DEPLOY_MODE === "saas" && !allowSaasLocalJson()) {
    throw new Error("SaaS 模式写入管理员前必须配置 Supabase/PostgreSQL，或显式设置 ALLOW_SAAS_LOCAL_JSON=true。");
  }
  await mkdir(path.dirname(storePath), { recursive: true });
  await writeFile(storePath, `${JSON.stringify(store, null, 2)}\n`, "utf8");
}

function supabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/$/, "") || "";
}

function useSupabasePersistence() {
  return process.env.DEPLOY_MODE === "saas" && Boolean(supabaseUrl() && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

function allowSaasLocalJson() {
  return process.env.ALLOW_SAAS_LOCAL_JSON === "true";
}

function supabaseHeaders(extra = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return {
    apikey: key,
    authorization: `Bearer ${key}`,
    ...extra
  };
}

async function readSupabaseStore() {
  const response = await fetch(`${supabaseUrl()}/rest/v1/app_state?id=eq.default&select=data`, {
    headers: supabaseHeaders({ accept: "application/json" })
  });
  if (!response.ok) throw new Error(`读取 Supabase app_state 失败：${response.status} ${await response.text()}`);
  const rows = await response.json();
  return rows[0]?.data || emptyStore();
}

async function writeSupabaseStore(store) {
  const response = await fetch(`${supabaseUrl()}/rest/v1/app_state?on_conflict=id`, {
    method: "POST",
    headers: supabaseHeaders({
      "content-type": "application/json",
      prefer: "resolution=merge-duplicates,return=minimal"
    }),
    body: JSON.stringify({ id: "default", data: store })
  });
  if (!response.ok) throw new Error(`写入 Supabase app_state 失败：${response.status} ${await response.text()}`);
}

function addFreeSubscription(store, userId) {
  store.userSubscriptions ??= [];
  if (store.userSubscriptions.some((item) => item.userId === userId && item.status === "active")) return;
  const now = new Date();
  const end = new Date(now);
  end.setFullYear(end.getFullYear() + 100);
  store.userSubscriptions.push({
    id: uid("user_sub"),
    userId,
    planId: "plan-free",
    status: "active",
    startedAt: now.toISOString(),
    currentPeriodStart: now.toISOString(),
    currentPeriodEnd: end.toISOString(),
    cancelAtPeriodEnd: false,
    source: "manual",
    createdAt: now.toISOString(),
    updatedAt: now.toISOString()
  });
}

async function main() {
  const rl = readline.createInterface({ input, output });
  const email = (process.env.ADMIN_EMAIL || await rl.question("管理员邮箱: ")).trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || await rl.question("管理员密码: ");
  const role = (process.env.ADMIN_ROLE || "super_admin").trim();
  rl.close();

  if (!email.includes("@")) throw new Error("ADMIN_EMAIL 不是有效邮箱。");
  if (!password || password.length < 6) throw new Error("ADMIN_PASSWORD 至少 6 位。");
  if (!["admin", "super_admin"].includes(role)) throw new Error("ADMIN_ROLE 必须是 admin 或 super_admin。");

  const store = await readStore();
  store.users ??= [];
  store.settings ??= {};
  store.plans = store.plans?.length ? store.plans : [freePlan()];
  const now = new Date().toISOString();
  const existing = store.users.find((user) => user.email === email);
  const { hash, salt } = passwordHash(password);

  if (existing) {
    existing.role = role;
    existing.status = "active";
    existing.passwordHash = hash;
    existing.passwordSalt = salt;
    existing.authProvider = "password";
    existing.updatedAt = now;
    store.settings[existing.id] ??= defaultSettings();
    addFreeSubscription(store, existing.id);
    await writeStore(store);
    console.log(`已更新管理员：${email}，角色：${role}`);
    return;
  }

  const user = {
    id: uid("user"),
    email,
    name: email.split("@")[0],
    plan: "个人版",
    authProvider: "password",
    role,
    status: "active",
    passwordHash: hash,
    passwordSalt: salt,
    createdAt: now,
    updatedAt: now
  };
  store.users.push(user);
  store.settings[user.id] = defaultSettings();
  addFreeSubscription(store, user.id);
  store.auditLogs ??= [];
  store.auditLogs.push({
    id: uid("audit"),
    userId: user.id,
    action: "admin.bootstrap",
    resourceType: "user",
    resourceId: user.id,
    metadata: { role },
    createdAt: now
  });
  await writeStore(store);
  console.log(`已创建管理员：${email}，角色：${role}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
