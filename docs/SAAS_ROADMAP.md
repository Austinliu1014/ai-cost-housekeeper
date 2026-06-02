# AI 成本管家 SaaS 化说明

## 模式切换

- `DEPLOY_MODE=local`：本地单用户免登录，不启用会员限制和支付权限。
- `DEPLOY_MODE=saas`：云端多用户模式，启用注册登录、数据隔离、套餐权限、订单和手动支付审核。

## 已完成的第一阶段骨架

- 套餐：Free、个人 Pro 月付、个人 Pro 年付、团队版月付、团队版年付、企业版。
- 会员：`UserSubscription` 支持 active、trialing、past_due、canceled、expired。
- 订单：`Order` 支持 pending_payment、pending_review、paid、rejected、canceled、refunded。
- 手动支付：用户创建订单、上传付款截图、管理员审核通过后自动开通会员。
- 权限：免费版限制 5 个 AI 工具，导出和完整 AI 报告需要升级。
- PWA：manifest、service worker、离线页、安装提示、Web Push 事件预留。
- 合规：用户协议、隐私政策、会员服务协议、数据安全说明。
- Prisma：`prisma/schema.prisma` 提供 PostgreSQL 正式落库模型。

## 预留能力

- Redis：用于缓存、异步任务队列、提醒扫描去重。
- Cron Job：每日扫描到期订阅，生成站内提醒并预留邮件发送。
- 邮件服务：Resend、SendGrid、阿里云邮件推送。
- 文件存储：S3、阿里云 OSS、腾讯云 COS。
- 支付：微信支付、支付宝、Stripe，正式接入时必须验签和幂等处理。
- 备份：PostgreSQL 每日备份、对象存储备份、恢复演练和导出个人数据。
