-- CreateTable
CREATE TABLE "agent_tools" (
    "id" TEXT NOT NULL,
    "owner_type" "OwnerType" NOT NULL,
    "owner_id" TEXT NOT NULL,
    "created_by_user_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "vendor" TEXT,
    "official_url" TEXT,
    "description" TEXT,
    "tool_type" TEXT NOT NULL,
    "logo_url" TEXT,
    "tags" JSONB NOT NULL DEFAULT '[]',
    "purchase_status" TEXT NOT NULL,
    "pricing_type" TEXT NOT NULL,
    "price_amount" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'CNY',
    "billing_cycle" TEXT NOT NULL,
    "purchase_date" TIMESTAMP(3),
    "expiry_date" TIMESTAMP(3),
    "auto_renew" BOOLEAN NOT NULL DEFAULT false,
    "payment_method" TEXT,
    "account_identifier" TEXT,
    "model_source" TEXT NOT NULL,
    "cost_source" TEXT NOT NULL,
    "builtin_model_name" TEXT,
    "builtin_model_price" TEXT,
    "selected_model_id" TEXT,
    "selected_api_provider_id" TEXT,
    "allow_external_api_key" BOOLEAN NOT NULL DEFAULT false,
    "allow_builtin_model" BOOLEAN NOT NULL DEFAULT true,
    "allow_local_model" BOOLEAN NOT NULL DEFAULT false,
    "allow_model_switch" BOOLEAN NOT NULL DEFAULT false,
    "primary_domain" TEXT,
    "use_case_ids" JSONB NOT NULL DEFAULT '[]',
    "suitable_tasks" JSONB NOT NULL DEFAULT '[]',
    "unsuitable_tasks" JSONB NOT NULL DEFAULT '[]',
    "usage_frequency" TEXT NOT NULL,
    "monthly_usage_count" INTEGER NOT NULL DEFAULT 0,
    "monthly_cost_estimate" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "value_score" INTEGER NOT NULL DEFAULT 7,
    "efficiency_score" INTEGER NOT NULL DEFAULT 7,
    "cost_performance_score" INTEGER NOT NULL DEFAULT 7,
    "keep_recommendation" TEXT NOT NULL,
    "replacement_tool_ids" JSONB NOT NULL DEFAULT '[]',
    "deployment_type" TEXT NOT NULL,
    "data_sensitivity_level" TEXT NOT NULL,
    "commercial_use_allowed" TEXT NOT NULL,
    "notes" TEXT,
    "linked_subscription_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "deleted_at" TIMESTAMP(3),

    CONSTRAINT "agent_tools_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tool_use_cases" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "description" TEXT,
    "examples" JSONB NOT NULL DEFAULT '[]',
    "recommended_tool_types" JSONB NOT NULL DEFAULT '[]',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tool_use_cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_providers" (
    "id" TEXT NOT NULL,
    "owner_type" "OwnerType" NOT NULL,
    "owner_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "provider_type" TEXT NOT NULL,
    "official_url" TEXT,
    "account_identifier" TEXT,
    "purchase_status" TEXT NOT NULL,
    "balance" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "currency" TEXT NOT NULL DEFAULT 'CNY',
    "billing_type" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "api_providers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "model_assets" (
    "id" TEXT NOT NULL,
    "api_provider_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "model_family" TEXT,
    "input_price" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "output_price" DECIMAL(65,30) NOT NULL DEFAULT 0,
    "context_length" INTEGER NOT NULL DEFAULT 0,
    "supports_text" BOOLEAN NOT NULL DEFAULT true,
    "supports_image" BOOLEAN NOT NULL DEFAULT false,
    "supports_audio" BOOLEAN NOT NULL DEFAULT false,
    "supports_video" BOOLEAN NOT NULL DEFAULT false,
    "supports_coding" BOOLEAN NOT NULL DEFAULT false,
    "supports_agent" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "model_assets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "agent_tools_owner_type_owner_id_idx" ON "agent_tools"("owner_type", "owner_id");

-- CreateIndex
CREATE INDEX "agent_tools_tool_type_purchase_status_idx" ON "agent_tools"("tool_type", "purchase_status");

-- CreateIndex
CREATE INDEX "agent_tools_cost_source_idx" ON "agent_tools"("cost_source");

-- CreateIndex
CREATE INDEX "tool_use_cases_domain_idx" ON "tool_use_cases"("domain");

-- CreateIndex
CREATE INDEX "api_providers_owner_type_owner_id_idx" ON "api_providers"("owner_type", "owner_id");

-- CreateIndex
CREATE INDEX "model_assets_api_provider_id_idx" ON "model_assets"("api_provider_id");

-- AddForeignKey
ALTER TABLE "model_assets" ADD CONSTRAINT "model_assets_api_provider_id_fkey" FOREIGN KEY ("api_provider_id") REFERENCES "api_providers"("id") ON DELETE CASCADE ON UPDATE CASCADE;
