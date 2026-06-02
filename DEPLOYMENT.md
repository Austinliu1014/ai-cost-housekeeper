# AI 成本管家部署文档

这份文档面向第一次部署 Web/PWA SaaS 的用户。第一阶段推荐使用：

- 前端和 API：Next.js，部署到 Vercel
- 数据库：Supabase PostgreSQL
- 文件存储：Supabase Storage
- 支付：人工收款二维码 + 付款凭证上传 + 管理员审核

项目支持两种运行模式：

- `DEPLOY_MODE=local`：本地单用户模式，自动使用本地用户，不启用价格、订单和支付。
- `DEPLOY_MODE=saas`：线上 SaaS 模式，启用注册登录、多用户隔离、套餐、订单、付款审核和管理员后台。

## 1. 本地运行方法

1. 安装 Node.js，建议 Node.js 20 或 22。
2. 在项目目录安装依赖：

```bash
npm install
```

3. 复制环境变量：

```bash
cp .env.example .env.local
```

4. 本地单用户使用时，修改 `.env.local`：

```bash
DEPLOY_MODE=local
NEXT_PUBLIC_APP_URL=http://localhost:3000
COOKIE_SECURE=false
```

5. 启动开发服务：

```bash
npm run dev
```

6. 打开：

```text
http://localhost:3000
```

本地模式会自动进入工作台，不需要注册登录，不启用订单和支付。

## 2. GitHub 上传代码方法

1. 在 GitHub 创建一个新仓库，例如 `ai-cost-housekeeper`。
2. 在本地项目目录初始化 Git：

```bash
git init
git add .
git commit -m "initial ai cost housekeeper"
```

3. 关联远程仓库：

```bash
git remote add origin https://github.com/你的账号/ai-cost-housekeeper.git
git branch -M main
git push -u origin main
```

注意：`.env`、`.env.local`、`.data` 已在 `.gitignore` 中，不能提交到 GitHub。

## 3. Supabase 配置方法

1. 打开 Supabase，创建新项目。
2. 进入 Project Settings，获取：
   - `DATABASE_URL`
   - `DIRECT_URL`
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY`

3. 在 Supabase Storage 创建 3 个 Buckets：
   - `payment-proofs`
   - `invoices`
   - `avatars`

4. 建议这 3 个 Bucket 都设为 Private。

5. 权限要求：
   - 付款截图不要公开访问。
   - 用户上传后，通过本项目的 `/api/uploads/[file]` 读取。
   - 后端使用 `SUPABASE_SERVICE_ROLE_KEY` 读取文件，再做本人/管理员权限校验。
   - `SUPABASE_SERVICE_ROLE_KEY` 只能放在 Vercel 后端环境变量中，不能暴露给前端。

## 4. 数据库迁移方法

项目已包含 Prisma schema 和初始迁移。

生产环境或 Vercel 部署前执行：

```bash
npx prisma generate
npx prisma migrate deploy
```

开发环境可以使用：

```bash
npx prisma migrate dev
```

第一阶段应用会把运行状态保存到 Supabase PostgreSQL 的 `app_state` JSONB 表，确保 Vercel Serverless 环境下数据不丢。后续可以逐步迁移到完整关系型表。

## 5. Vercel 部署方法

1. 登录 Vercel。
2. 点击 New Project。
3. 导入 GitHub 上的 `ai-cost-housekeeper` 仓库。
4. Framework 选择 Next.js。
5. 在 Environment Variables 填写 `.env.example` 中的变量。
6. SaaS 模式至少需要：

```bash
DEPLOY_MODE=saas
NEXT_PUBLIC_APP_NAME=AI成本管家
NEXT_PUBLIC_APP_URL=https://your-domain.com
DATABASE_URL=你的 Supabase pooled connection string
DIRECT_URL=你的 Supabase direct connection string
NEXT_PUBLIC_SUPABASE_URL=你的 Supabase URL
NEXT_PUBLIC_SUPABASE_ANON_KEY=你的 anon key
SUPABASE_SERVICE_ROLE_KEY=你的 service role key
AUTH_SECRET=至少 32 位随机字符串
COOKIE_SECURE=true
PAYMENT_MODE=manual
STORAGE_PROVIDER=supabase
STORAGE_BUCKET_PAYMENT_PROOFS=payment-proofs
STORAGE_BUCKET_INVOICES=invoices
STORAGE_BUCKET_AVATARS=avatars
```

如果 SaaS 模式没有配置 Supabase/PostgreSQL，应用会拒绝隐式使用本地 JSON，避免 Vercel 等无状态平台导致用户数据丢失。只有单台云服务器小范围 Beta，并且数据目录已持久化和备份时，才建议显式设置：

```bash
ALLOW_SAAS_LOCAL_JSON=true
AI_COST_DATA_DIR=/var/lib/ai-cost-housekeeper
```

7. 点击 Deploy。
8. 部署完成后打开 Vercel 分配的网址测试。
9. 可访问 `/api/health` 查看基础部署健康状态。

## 6. 域名绑定方法

1. 在 Vercel 项目中进入 Settings。
2. 打开 Domains。
3. 添加自定义域名，例如 `ai-cost.example.com`。
4. 到域名服务商配置 DNS：
   - 子域名通常添加 CNAME 到 Vercel 提供的目标。
   - 根域名按 Vercel 提示添加 A 记录或 ALIAS。
5. 等待 DNS 生效。
6. 生效后把 `NEXT_PUBLIC_APP_URL` 改成正式域名。

## 7. PWA 测试方法

Chrome / Edge：

1. 打开正式网站。
2. 地址栏右侧检查是否出现安装按钮。
3. 点击安装。
4. 安装后从桌面或应用列表打开。

iPhone Safari：

1. 用 Safari 打开正式网站。
2. 点击分享按钮。
3. 选择“添加到主屏幕”。
4. 从桌面图标打开。

PWA 配置文件：

- `public/manifest.json`
- `public/sw.js`
- `src/components/add-to-home-screen-banner.tsx`
- `src/components/pwa-register.tsx`

Service Worker 不缓存 `/api/*`、`/checkout/*`、`/admin/*`，避免缓存敏感 API 数据、付款截图和后台页面。

## 8. 管理员账号设置方法

首次部署后创建管理员：

```bash
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=请换成强密码 ADMIN_ROLE=super_admin npm run create-admin
```

也可以先把下面变量放入 `.env.local`，再运行：

```bash
ADMIN_EMAIL=
ADMIN_PASSWORD=
ADMIN_ROLE=super_admin
npm run create-admin
```

说明：

- `admin` 可以进入后台审核订单。
- `super_admin` 作为最高管理员使用。
- SaaS 模式下，普通注册用户不会自动成为管理员。
- 管理员必须通过 `npm run create-admin` 创建或更新。
- 管理员后台入口包括 `/admin/orders` 和 `/admin/leads`。

审核订单：

1. 管理员登录。
2. 打开 `/admin/orders`。
3. 查看待审核订单。
4. 查看付款截图、金额、付款方式和用户账号。
5. 点击审核通过后，系统自动开通会员。
6. 点击审核拒绝后，用户可以重新提交凭证。

## 9. 手动支付测试方法

1. 普通用户注册并登录。
2. 打开价格页或工作台中的会员模块。
3. 选择套餐。
4. 系统创建订单并进入结算页。
5. 用户扫码付款。
6. 用户上传付款截图，填写实付金额、付款方式、付款时间和付款账号。
7. 订单状态变成 `pending_review`。
8. 管理员进入 `/admin/orders`。
9. 审核通过。
10. 用户会员权限自动生效。

测试时可以使用人工收款二维码，不需要接入正式微信支付或支付宝接口。

## 10. 国内正式部署注意事项

如果部署在中国大陆服务器，通常需要：

- ICP 备案
- 公安联网备案
- 公司主体或个体工商户主体
- 商家收款码或正式支付商户号
- 用户协议
- 隐私政策
- 会员服务协议
- 数据安全说明

备案号环境变量：

```bash
NEXT_PUBLIC_ICP_NUMBER=
NEXT_PUBLIC_POLICE_RECORD_NUMBER=
```

如果为空，Footer 不显示备案号。

后续正式商业化时建议接入：

- 微信支付
- 支付宝支付
- 发票申请流程
- 邮件通知
- 操作日志审计导出
