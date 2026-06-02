export const platformTypes = [
  "通用大模型",
  "API 平台",
  "AI 编程",
  "AI 绘图",
  "AI 视频",
  "AI 音频",
  "自动化工具",
  "中转站",
  "自定义"
] as const;

export const subscriptionTypes = [
  "月付",
  "季度付",
  "半年付",
  "年付",
  "试用",
  "按量付费",
  "充值余额",
  "企业账号"
] as const;

export const billingModes = [
  "一次性付费",
  "每月自动扣款",
  "每年自动扣款"
] as const;

export const currencies = ["CNY", "USD", "HKD", "EUR", "JPY"] as const;

export const paymentMethods = [
  "支付宝",
  "微信",
  "银行卡",
  "PayPal",
  "虚拟卡",
  "其他"
] as const;

export const subscriptionStatuses = [
  "在用",
  "试用",
  "已取消",
  "暂停",
  "闲置"
] as const;

export const usageFrequencies = ["高", "中", "低", "几乎不用"] as const;

export const useCases = [
  "写作",
  "内容生产",
  "编程",
  "AI 编程",
  "代码审查",
  "搜索",
  "研究",
  "绘图",
  "视频",
  "音频",
  "自动化",
  "智能体",
  "办公",
  "数据分析",
  "知识库",
  "客服",
  "销售",
  "产品设计",
  "PPT / 文档",
  "翻译",
  "会议纪要",
  "教育学习"
] as const;

export type PlatformType = (typeof platformTypes)[number];
export type SubscriptionType = (typeof subscriptionTypes)[number];
export type BillingMode = (typeof billingModes)[number];
export type Currency = (typeof currencies)[number];
export type PaymentMethod = (typeof paymentMethods)[number];
export type SubscriptionStatus = (typeof subscriptionStatuses)[number];
export type UsageFrequency = (typeof usageFrequencies)[number];
export type UseCase = (typeof useCases)[number];

export type UserPlan = "个人版" | "团队版";
export type DeployMode = "local" | "saas";
export type UserRole = "user" | "admin" | "super_admin";
export type UserStatus = "active" | "disabled" | "deleted";
export type AuthProvider = "password" | "magic_link" | "google" | "wechat" | "local" | "demo";
export type PlanCode =
  | "free"
  | "pro_monthly"
  | "pro_yearly"
  | "team_monthly"
  | "team_yearly"
  | "enterprise";
export type BillingCycle = "free" | "monthly" | "yearly" | "one_time" | "custom";
export type SubscriptionLifecycleStatus = "active" | "trialing" | "past_due" | "canceled" | "expired";
export type SubscriptionSource = "manual" | "wechat_pay" | "alipay" | "stripe" | "admin" | "redemption";
export type OrderStatus = "pending_payment" | "pending_review" | "paid" | "rejected" | "canceled" | "refunded";
export type PaymentProvider = "manual" | "wechat_pay" | "alipay" | "stripe" | "paddle";
export type ManualPaymentMethod = "wechat_qr" | "alipay_qr" | "bank_transfer" | "other";
export type PaymentProofStatus = "submitted" | "approved" | "rejected";
export type NotificationType = "payment" | "subscription" | "system";
export type RedemptionDuration = "one_month" | "one_quarter" | "half_year" | "one_year";
export type RedemptionCodeStatus = "active" | "disabled" | "expired";
export type OwnerType = "user" | "team";
export type TeamRole = "owner" | "admin" | "member" | "viewer";
export type TeamStatus = "active" | "disabled" | "deleted";
export type TeamMemberStatus = "invited" | "active" | "removed";
export type ReminderChannel = "in_app" | "email" | "wechat" | "feishu" | "wecom";
export type ReminderStatus = "pending" | "sent" | "failed" | "canceled";
export type ReminderType = "expiry" | "trial_end" | "budget_limit" | "balance_low" | "idle_tool";
export type EnterpriseLeadStatus = "new" | "contacted" | "qualified" | "converted" | "closed";
export type AgentToolType =
  | "agent"
  | "coding_agent"
  | "automation"
  | "low_code"
  | "browser_agent"
  | "desktop_agent"
  | "knowledge_base"
  | "office_assistant"
  | "data_analysis"
  | "content_creation"
  | "enterprise_app_builder"
  | "custom";
export type AgentPurchaseStatus = "purchased" | "trialing" | "free" | "not_purchased" | "expired" | "canceled" | "unknown";
export type AgentPricingType = "free" | "monthly" | "yearly" | "pay_as_you_go" | "lifetime" | "usage_based" | "custom" | "unknown";
export type AgentBillingCycle = "none" | "monthly" | "yearly" | "one_time" | "usage_based" | "custom";
export type AgentModelSource = "user_owned_model" | "tool_builtin_model" | "both" | "unknown";
export type AgentCostSource = "user_api_key" | "tool_subscription" | "tool_credits" | "free_quota" | "mixed" | "unknown";
export type AgentUsageFrequency = "high" | "medium" | "low" | "rarely" | "unused";
export type AgentKeepRecommendation = "keep" | "downgrade" | "cancel" | "observe" | "unknown";
export type AgentDeploymentType = "cloud" | "local" | "hybrid" | "unknown";
export type AgentDataSensitivityLevel = "low" | "medium" | "high" | "unknown";
export type AgentCommercialUseAllowed = "yes" | "no" | "unknown";
export type ApiProviderType = "official_api" | "aggregator" | "local" | "custom";

export interface User {
  id: string;
  email: string;
  phone?: string;
  name: string;
  avatarUrl?: string;
  authProvider?: AuthProvider;
  role?: UserRole;
  status?: UserStatus;
  plan: UserPlan;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PrivateUser extends User {
  passwordHash?: string;
  passwordSalt?: string;
}

export interface Session {
  id: string;
  userId: string;
  expiresAt: string;
  createdAt: string;
}

export interface BillingRecord {
  id: string;
  date: string;
  amount: number;
  currency: Currency;
  category: "会员费" | "API 费用" | "充值" | "其他";
  note: string;
}

export interface UsageRecord {
  id: string;
  month: string;
  inputTokens: number;
  outputTokens: number;
  apiCost: number;
  note: string;
}

export interface AISubscription {
  id: string;
  userId: string;
  ownerType?: OwnerType;
  ownerId?: string;
  createdByUserId?: string;
  platformName: string;
  platformType: PlatformType;
  website: string;
  accountIdentifier: string;
  planName: string;
  subscriptionType: SubscriptionType;
  billingMode: BillingMode;
  amount: number;
  currency: Currency;
  paymentMethod: PaymentMethod;
  purchaseDate: string;
  expiryDate: string;
  autoRenew: boolean;
  status: SubscriptionStatus;
  usageFrequency: UsageFrequency;
  notes: string;
  cancelUrl: string;
  invoiceFileName: string;
  monthlyTokens: number;
  inputTokens: number;
  outputTokens: number;
  monthlyApiCost: number;
  currentBalance: number;
  resetDate: string;
  commonModels: string;
  usagePlatforms: string[];
  primaryUseCases: string[];
  valueScore: number;
  keepRecommendation: "建议保留" | "建议观察" | "建议降级" | "建议取消";
  reminderDays: number[];
  lowBalanceThreshold: number;
  teamDepartment: string;
  ownerMember: string;
  createdAt: string;
  updatedAt: string;
  bills: BillingRecord[];
  usageLogs: UsageRecord[];
}

export interface Plan {
  id: string;
  code: PlanCode;
  name: string;
  price: number | "custom";
  currency: Currency;
  billingCycle: BillingCycle;
  maxAiTools: number | "unlimited";
  maxReminders: number | "unlimited";
  maxTeamMembers: number | "unlimited";
  allowExport: boolean;
  allowAiReport: boolean;
  allowTeam: boolean;
  allowApiUsageSync: boolean;
  allowBrowserExtension: boolean;
  allowInvoiceArchive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserSubscription {
  id: string;
  userId: string;
  planId: string;
  status: SubscriptionLifecycleStatus;
  startedAt: string;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  canceledAt?: string;
  source: SubscriptionSource;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  orderNo: string;
  userId: string;
  planId: string;
  amount: number | "custom";
  currency: Currency;
  status: OrderStatus;
  paymentProvider: PaymentProvider;
  paymentMethod?: ManualPaymentMethod | string;
  paidAt?: string;
  expiredAt: string;
  reviewedAt?: string;
  reviewedByAdminId?: string;
  rejectReason?: string;
  transactionId?: string;
  proofUrl?: string;
  reviewNote?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentProof {
  id: string;
  orderId: string;
  userId: string;
  amountPaid: number;
  paymentMethod: ManualPaymentMethod;
  payerName: string;
  payerAccount: string;
  paidAtUserInput: string;
  proofImageUrl: string;
  note: string;
  status: PaymentProofStatus;
  reviewedByAdminId?: string;
  reviewedAt?: string;
  rejectReason?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentTransaction {
  id: string;
  orderId: string;
  userId: string;
  provider: PaymentProvider;
  providerTransactionId?: string;
  amount: number | "custom";
  currency: Currency;
  status: string;
  rawCallback: Record<string, unknown>;
  createdAt: string;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  content: string;
  type: NotificationType;
  isRead: boolean;
  createdAt: string;
}

export interface PaymentSettings {
  id: string;
  wechatQrUrl: string;
  alipayQrUrl: string;
  bankAccountName: string;
  bankAccountNo: string;
  bankName: string;
  paymentInstruction: string;
  updatedAt: string;
}

export interface RedemptionCode {
  id: string;
  code: string;
  planId: string;
  duration: RedemptionDuration;
  maxRedemptions: number;
  redeemedCount: number;
  status: RedemptionCodeStatus;
  expiresAt?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RedemptionRecord {
  id: string;
  codeId: string;
  userId: string;
  userSubscriptionId: string;
  redeemedAt: string;
}

export interface Team {
  id: string;
  ownerUserId: string;
  name: string;
  planId?: string;
  status: TeamStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TeamMember {
  id: string;
  teamId: string;
  userId?: string;
  role: TeamRole;
  invitedEmail: string;
  status: TeamMemberStatus;
  joinedAt?: string;
  createdAt: string;
}

export interface Reminder {
  id: string;
  ownerType: OwnerType;
  ownerId: string;
  aiToolId: string;
  reminderType: ReminderType;
  remindAt: string;
  channel: ReminderChannel;
  status: ReminderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  userId?: string;
  teamId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  ip?: string;
  userAgent?: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface EnterpriseLead {
  id: string;
  companyName: string;
  contactName: string;
  phone: string;
  wechat: string;
  email: string;
  teamSize: string;
  aiToolCount: string;
  monthlyAiBudget: string;
  needs: string;
  status: EnterpriseLeadStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ApiProvider {
  id: string;
  ownerType: OwnerType;
  ownerId: string;
  name: string;
  providerType: ApiProviderType;
  officialUrl: string;
  accountIdentifier: string;
  purchaseStatus: AgentPurchaseStatus;
  balance: number;
  currency: Currency;
  billingType: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ModelAsset {
  id: string;
  apiProviderId: string;
  name: string;
  modelFamily: string;
  inputPrice: number;
  outputPrice: number;
  contextLength: number;
  supportsText: boolean;
  supportsImage: boolean;
  supportsAudio: boolean;
  supportsVideo: boolean;
  supportsCoding: boolean;
  supportsAgent: boolean;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface ToolUseCase {
  id: string;
  name: string;
  domain: string;
  description: string;
  examples: string[];
  recommendedToolTypes: AgentToolType[];
  createdAt: string;
  updatedAt: string;
}

export interface AgentTool {
  id: string;
  ownerType: OwnerType;
  ownerId: string;
  createdByUserId: string;
  name: string;
  vendor: string;
  officialUrl: string;
  description: string;
  toolType: AgentToolType;
  logoUrl: string;
  tags: string[];
  purchaseStatus: AgentPurchaseStatus;
  pricingType: AgentPricingType;
  priceAmount: number;
  currency: Currency;
  billingCycle: AgentBillingCycle;
  purchaseDate: string;
  expiryDate: string;
  autoRenew: boolean;
  paymentMethod: string;
  accountIdentifier: string;
  modelSource: AgentModelSource;
  costSource: AgentCostSource;
  builtinModelName: string;
  builtinModelPrice: string;
  selectedModelId: string;
  selectedApiProviderId: string;
  allowExternalApiKey: boolean;
  allowBuiltinModel: boolean;
  allowLocalModel: boolean;
  allowModelSwitch: boolean;
  primaryDomain: string;
  useCaseIds: string[];
  suitableTasks: string[];
  unsuitableTasks: string[];
  usageFrequency: AgentUsageFrequency;
  monthlyUsageCount: number;
  monthlyCostEstimate: number;
  valueScore: number;
  efficiencyScore: number;
  costPerformanceScore: number;
  keepRecommendation: AgentKeepRecommendation;
  replacementToolIds: string[];
  deploymentType: AgentDeploymentType;
  dataSensitivityLevel: AgentDataSensitivityLevel;
  commercialUseAllowed: AgentCommercialUseAllowed;
  notes: string;
  linkedSubscriptionId?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export type SubscriptionInput = Partial<
  Omit<AISubscription, "id" | "userId" | "createdAt" | "updatedAt">
> & {
  platformName: string;
};

export interface AppSettings {
  baseCurrency: Currency;
  monthlyBudget: number;
  rates: Record<Currency, number>;
  reminderEmailEnabled: boolean;
  enterpriseBotReserved: boolean;
  lowBalanceDefault: number;
}

export interface DashboardStats {
  monthSpend: number;
  yearSpend: number;
  totalSpend: number;
  nextMonthProjected: number;
  upcomingCount: number;
  idleCount: number;
  balanceWarningCount: number;
  apiCost: number;
  membershipCost: number;
}

export interface MonthlyReport {
  month: string;
  totalSpend: number;
  apiSpend: number;
  membershipSpend: number;
  idleWaste: number;
  renewalRisk: number;
  recommendations: string[];
  budgetAdvice: string;
}

export type ReminderLevel = "info" | "warning" | "critical";
export type ReminderKind =
  | "expiry"
  | "trial"
  | "balance"
  | "budget"
  | "idle"
  | "low-value";

export interface CostReminder {
  id: string;
  subscriptionId?: string;
  platformName?: string;
  kind: ReminderKind;
  level: ReminderLevel;
  title: string;
  message: string;
  dueDate?: string;
  amountImpact?: number;
  actionLabel: string;
}

export interface Wish {
  id: string;
  userId: string;
  authorName: string;
  title: string;
  description: string;
  status: "收集中" | "已采纳" | "开发中" | "已完成";
  likes: number;
  likedBy: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StoreShape {
  users: PrivateUser[];
  sessions: Session[];
  subscriptions: AISubscription[];
  agentTools: AgentTool[];
  toolUseCases: ToolUseCase[];
  apiProviders: ApiProvider[];
  modelAssets: ModelAsset[];
  settings: Record<string, AppSettings>;
  wishes: Wish[];
  plans: Plan[];
  userSubscriptions: UserSubscription[];
  orders: Order[];
  paymentProofs: PaymentProof[];
  paymentTransactions: PaymentTransaction[];
  notifications: Notification[];
  paymentSettings?: PaymentSettings;
  redemptionCodes: RedemptionCode[];
  redemptionRecords: RedemptionRecord[];
  teams: Team[];
  teamMembers: TeamMember[];
  reminders: Reminder[];
  auditLogs: AuditLog[];
  enterpriseLeads: EnterpriseLead[];
}
