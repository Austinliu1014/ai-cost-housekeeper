# AI 成本管家生产环境检查清单

上线前请逐项检查。第一阶段目标是 Web/PWA SaaS + Supabase + 手动收款审核，不包含正式微信支付、支付宝、Stripe、小程序或原生 App。

## 1. 安全检查

- [ ] `.env`、`.env.local` 不得提交到 GitHub。
- [ ] 数据库密码不得出现在代码、截图、README 或 issue 中。
- [ ] SaaS 模式必须配置 Supabase/PostgreSQL，或明确设置 `ALLOW_SAAS_LOCAL_JSON=true` 并完成数据备份。
- [ ] SaaS 模式下管理员必须通过 `npm run create-admin` 创建，不能依赖首个注册用户自动成为管理员。
- [ ] `SUPABASE_SERVICE_ROLE_KEY` 只能在后端环境变量中使用，不能出现在前端代码或 `NEXT_PUBLIC_*` 变量中。
- [ ] 注册和登录接口已启用限流。
- [ ] 用户数据查询必须按 `user_id` / `team_id` 隔离。
- [ ] 付款截图仅本人和管理员可查看。
- [ ] 手动支付凭证必须是当前用户上传的 `payment_proof_*` 文件。
- [ ] Supabase Storage 的 `payment-proofs`、`invoices`、`avatars` Bucket 建议设为 Private。
- [ ] 管理员接口必须鉴权，只有 `admin` / `super_admin` 可以访问。
- [ ] 订单金额必须以后端 Plan 表为准，前端不能决定价格。
- [ ] 审核订单必须写入 AuditLog。
- [ ] 审核通过接口必须防止重复开通，已支付订单不能重复审核。
- [ ] 上传文件必须限制类型和大小。
- [ ] API 错误日志不得输出用户密码、付款截图原始内容或密钥。

## 2. 功能检查

- [ ] 注册登录正常。
- [ ] 本地模式 `DEPLOY_MODE=local` 可免登录进入工作台。
- [ ] SaaS 模式 `DEPLOY_MODE=saas` 未登录时必须显示登录/注册。
- [ ] 添加 AI 工具正常。
- [ ] 免费版最多 5 个 AI 工具限制正常。
- [ ] 价格页正常。
- [ ] 会员模块正常。
- [ ] 兑换码入口正常。
- [ ] 创建订单正常。
- [ ] 结算页能展示微信/支付宝收款二维码。
- [ ] 上传付款截图正常。
- [ ] Supabase Storage 中可以看到付款截图文件。
- [ ] 后台订单列表正常。
- [ ] 管理员审核通过正常。
- [ ] 审核通过后会员权限正常。
- [ ] 审核拒绝后用户可重新提交付款凭证。
- [ ] 账单页/会员记录正常。
- [ ] 企业线索表单正常。
- [ ] `/api/health` 返回健康状态。
- [ ] PWA 可安装。
- [ ] 手机端、平板、电脑端显示正常。

## 3. 商业检查

- [ ] 首页说明清楚。
- [ ] 价格页说明清楚。
- [ ] 免费版、Pro、团队版、企业版权益清楚。
- [ ] 付款备注说明清楚。
- [ ] 人工审核说明清楚。
- [ ] 退款规则清楚。
- [ ] 联系方式清楚。
- [ ] 用户协议已添加。
- [ ] 隐私政策已添加。
- [ ] 会员服务协议已添加。
- [ ] 数据安全说明已添加。
- [ ] 企业咨询/预约诊断入口可用。
- [ ] 收款二维码使用商家主体或可长期稳定使用的收款方式。

## 4. 合规检查

- [ ] 海外测试部署：备案号可为空。
- [ ] 国内正式部署：页面底部支持展示 ICP 备案号。
- [ ] 国内正式部署：页面底部支持展示公安备案号。
- [ ] Footer 从环境变量读取备案号：

```bash
NEXT_PUBLIC_ICP_NUMBER=
NEXT_PUBLIC_POLICE_RECORD_NUMBER=
```

- [ ] 如果备案号为空，Footer 不显示占位备案信息。
- [ ] 如果正式收费，建议使用公司主体、商家收款码、用户协议、隐私政策和会员协议。
- [ ] 如果保存用户敏感信息，确认加密、删除、导出和审计流程。

## 5. Vercel / Supabase 检查

- [ ] Vercel 环境变量已完整填写。
- [ ] `DEPLOY_MODE=saas`。
- [ ] `ALLOW_SAAS_LOCAL_JSON=false` 或不设置。
- [ ] `COOKIE_SECURE=true`。
- [ ] `NEXT_PUBLIC_APP_URL` 是正式 HTTPS 域名。
- [ ] Supabase `DATABASE_URL` 使用 pooled connection string。
- [ ] Supabase `DIRECT_URL` 使用 direct connection string。
- [ ] 已执行 `npx prisma migrate deploy`。
- [ ] Supabase 存在 `app_state` 表。
- [ ] Supabase Storage Buckets 已创建。
- [ ] `SUPABASE_SERVICE_ROLE_KEY` 没有暴露在浏览器网络请求或页面源码中。
