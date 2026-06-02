-- AI 成本管家 PostgreSQL / Supabase schema draft.
-- 第一版代码使用本地 JSON 持久化保证可运行；接入真实数据库时可按此 schema 建表。

create extension if not exists pgcrypto;

-- First-stage SaaS persistence adapter.
-- The current application can store its full StoreShape JSON here when deployed
-- to Vercel + Supabase, so data survives serverless restarts before a full
-- table-by-table repository layer is introduced.
create table if not exists app_state (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists app_users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  name text not null,
  plan text not null default '个人版',
  password_hash text,
  password_salt text,
  created_at timestamptz not null default now()
);

create table if not exists user_sessions (
  id text primary key,
  user_id uuid not null references app_users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists app_settings (
  user_id uuid primary key references app_users(id) on delete cascade,
  base_currency text not null default 'CNY',
  monthly_budget numeric(14, 2) not null default 3000,
  rates jsonb not null default '{"CNY":1,"USD":7.2,"HKD":0.92,"EUR":7.8,"JPY":0.05}'::jsonb,
  reminder_email_enabled boolean not null default true,
  enterprise_bot_reserved boolean not null default true,
  low_balance_default numeric(14, 2) not null default 50
);

create table if not exists ai_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_users(id) on delete cascade,
  platform_name text not null,
  platform_type text not null,
  website text,
  account_identifier text,
  plan_name text,
  subscription_type text not null,
  billing_mode text not null default '一次性付费',
  amount numeric(14, 2) not null default 0,
  currency text not null default 'CNY',
  payment_method text not null default '其他',
  purchase_date date,
  expiry_date date,
  auto_renew boolean not null default false,
  status text not null default '在用',
  usage_frequency text not null default '中',
  notes text,
  cancel_url text,
  invoice_file_name text,
  monthly_tokens bigint not null default 0,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  monthly_api_cost numeric(14, 2) not null default 0,
  current_balance numeric(14, 2) not null default 0,
  reset_date date,
  common_models text,
  usage_platforms text[] not null default '{}',
  primary_use_cases text[] not null default '{}',
  value_score int not null default 70,
  keep_recommendation text not null default '建议观察',
  reminder_days int[] not null default '{7,3,0}',
  low_balance_threshold numeric(14, 2) not null default 0,
  team_department text,
  owner_member text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists billing_records (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references ai_subscriptions(id) on delete cascade,
  date date not null,
  amount numeric(14, 2) not null,
  currency text not null default 'CNY',
  category text not null,
  note text
);

create table if not exists usage_records (
  id uuid primary key default gen_random_uuid(),
  subscription_id uuid not null references ai_subscriptions(id) on delete cascade,
  month text not null,
  input_tokens bigint not null default 0,
  output_tokens bigint not null default 0,
  api_cost numeric(14, 2) not null default 0,
  note text
);

create table if not exists agent_tools (
  id text primary key,
  owner_type text not null check (owner_type in ('user', 'team')),
  owner_id text not null,
  created_by_user_id text not null,
  name text not null,
  vendor text,
  official_url text,
  description text,
  tool_type text not null,
  logo_url text,
  tags jsonb not null default '[]'::jsonb,
  purchase_status text not null default 'unknown',
  pricing_type text not null default 'unknown',
  price_amount numeric(14, 2) not null default 0,
  currency text not null default 'CNY',
  billing_cycle text not null default 'none',
  purchase_date date,
  expiry_date date,
  auto_renew boolean not null default false,
  payment_method text,
  account_identifier text,
  model_source text not null default 'unknown',
  cost_source text not null default 'unknown',
  builtin_model_name text,
  builtin_model_price text,
  selected_model_id text,
  selected_api_provider_id text,
  allow_external_api_key boolean not null default false,
  allow_builtin_model boolean not null default true,
  allow_local_model boolean not null default false,
  allow_model_switch boolean not null default false,
  primary_domain text,
  use_case_ids jsonb not null default '[]'::jsonb,
  suitable_tasks jsonb not null default '[]'::jsonb,
  unsuitable_tasks jsonb not null default '[]'::jsonb,
  usage_frequency text not null default 'medium',
  monthly_usage_count int not null default 0,
  monthly_cost_estimate numeric(14, 2) not null default 0,
  value_score int not null default 7,
  efficiency_score int not null default 7,
  cost_performance_score int not null default 7,
  keep_recommendation text not null default 'observe',
  replacement_tool_ids jsonb not null default '[]'::jsonb,
  deployment_type text not null default 'unknown',
  data_sensitivity_level text not null default 'unknown',
  commercial_use_allowed text not null default 'unknown',
  notes text,
  linked_subscription_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create table if not exists tool_use_cases (
  id text primary key,
  name text not null,
  domain text not null,
  description text,
  examples jsonb not null default '[]'::jsonb,
  recommended_tool_types jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists api_providers (
  id text primary key,
  owner_type text not null check (owner_type in ('user', 'team')),
  owner_id text not null,
  name text not null,
  provider_type text not null,
  official_url text,
  account_identifier text,
  purchase_status text not null default 'unknown',
  balance numeric(14, 2) not null default 0,
  currency text not null default 'CNY',
  billing_type text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists model_assets (
  id text primary key,
  api_provider_id text not null references api_providers(id) on delete cascade,
  name text not null,
  model_family text,
  input_price numeric(14, 6) not null default 0,
  output_price numeric(14, 6) not null default 0,
  context_length int not null default 0,
  supports_text boolean not null default true,
  supports_image boolean not null default false,
  supports_audio boolean not null default false,
  supports_video boolean not null default false,
  supports_coding boolean not null default false,
  supports_agent boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists encrypted_platform_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_users(id) on delete cascade,
  subscription_id uuid references ai_subscriptions(id) on delete cascade,
  provider text not null,
  encrypted_api_key bytea not null,
  key_nonce bytea not null,
  key_fingerprint text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists feature_wishes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references app_users(id) on delete cascade,
  author_name text not null,
  title text not null,
  description text,
  status text not null default '收集中',
  likes int not null default 0,
  liked_by uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists teams (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references app_users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table if not exists team_members (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references teams(id) on delete cascade,
  user_id uuid references app_users(id) on delete set null,
  email text not null,
  department text,
  role text not null default 'member',
  created_at timestamptz not null default now()
);

create index if not exists idx_ai_subscriptions_user_id on ai_subscriptions(user_id);
create index if not exists idx_ai_subscriptions_expiry_date on ai_subscriptions(expiry_date);
create index if not exists idx_ai_subscriptions_status on ai_subscriptions(status);
create index if not exists idx_billing_subscription_id on billing_records(subscription_id);
create index if not exists idx_usage_subscription_id on usage_records(subscription_id);
create index if not exists idx_agent_tools_owner on agent_tools(owner_type, owner_id);
create index if not exists idx_agent_tools_type_status on agent_tools(tool_type, purchase_status);
create index if not exists idx_agent_tools_cost_source on agent_tools(cost_source);
create index if not exists idx_tool_use_cases_domain on tool_use_cases(domain);
create index if not exists idx_api_providers_owner on api_providers(owner_type, owner_id);
create index if not exists idx_model_assets_provider on model_assets(api_provider_id);
create index if not exists idx_feature_wishes_likes on feature_wishes(likes desc, updated_at desc);
