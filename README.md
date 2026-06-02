# AI 成本管家

AI 成本管家是一个开源的 AI Spend Management Web 应用，用来统一管理大模型会员、API 充值、Token 消耗、中转站余额、AI 编程工具订阅、账单截图、到期提醒和月度成本报告。

它面向 AI 重度个人用户、自媒体创作者、独立开发者、小型创业团队、AI 咨询公司和企业 AI 使用部门。第一阶段重点解决一个具体问题：把分散在 ChatGPT、Claude、Gemini、DeepSeek、通义千问、Kimi、豆包、OpenRouter、中转站、AI 编程工具和各类 AI 创作工具里的支出统一看清楚。

## 功能状态

当前仓库是 Community 版，适合自托管、二次开发、产品验证和团队内部试用。

已实现：

- 邮箱注册登录、本地单用户免登录模式
- AI 平台订阅台账增删改查
- 先选平台类型，再选平台名称；未收录平台可选“其他”自定义
- 套餐名称预设和自定义：Free、Go、Plus、Advanced、Pro、Business、Coding Plan、API 按量计费等
- 订阅类型：月付、季度付、半年付、年付、试用、按量付费、充值余额、企业账号
- 订阅方式：一次性付费、每月自动扣款、每年自动扣款
- 支付金额、币种、支付方式、购买日期、到期日期、自动续费、使用频率、状态、备注
- AI 专属字段：本月 Token、输入 Token、输出 Token、本月 API 费用、余额、额度重置时间、常用模型、主要用途、成本价值评分
- 成本统计看板：本月支出、年度支出、下月预计扣费、API/会员费用拆分、高成本排行
- 即将到期列表、闲置订阅列表、低频高成本识别
- 月度 AI 成本报告和保留/取消/降级建议
- AI 编程工具台账和使用平台多选，例如 OpenClaw、Claude Code、Codex、Alice、WorkBuddy、网易龙虾等
- CSV 导入、导出和模板下载
- 发票/账单截图上传
- 提醒中心：预算超额、到期、试用结束、余额不足、闲置、低价值评分
- 许愿池：用户提交想要的功能，其他人点赞，按点赞数排序
- 响应式 SaaS 后台界面、深色模式、PWA manifest
- SaaS 商业化骨架：价格页、升级页、手动支付订单、管理员审核、会员权限、企业线索入口
- OpenAI、Claude、Gemini、DeepSeek、通义千问、Kimi、智谱、豆包、文心、混元、星火、MiniMax、OpenRouter、SiliconFlow、302.AI 等接口结构预留

暂未实现或仍建议二次开发完善：

- 正式第三方支付回调
- 邮件提醒真实发送
- Google / 微信 OAuth 生产配置
- OCR 账单识别
- 邮箱账单解析
- 各大模型平台真实用量同步
- 完整团队成员、部门预算和费用归属
- 企业级审计、备份、权限矩阵和数据导出流程

## 技术栈

- Next.js App Router
- React
- Tailwind CSS
- Prisma
- PostgreSQL / Supabase 生产模型
- 本地 JSON 持久化模式
- PWA
- Docker / Vercel / Ubuntu 云服务器部署脚本

## 快速开始

建议使用 Node.js 20 或 22。

```bash
npm install
cp .env.example .env.local
npm run dev
```

本地体验时，把 `.env.local` 中的运行模式改为：

```bash
DEPLOY_MODE=local
NEXT_PUBLIC_APP_URL=http://localhost:3000
COOKIE_SECURE=false
```

然后打开：

```text
http://localhost:3000
```

本地模式会自动进入工作台，不需要注册登录。

## SaaS 模式

云端多人使用时，使用：

```bash
DEPLOY_MODE=saas
COOKIE_SECURE=true
NEXT_PUBLIC_APP_URL=https://your-domain.com
```

生产环境必须配置 Supabase PostgreSQL 和 Supabase Storage，或在单台云服务器小范围 Beta 时显式允许本地 JSON：

```bash
DATABASE_URL=
DIRECT_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
AUTH_SECRET=
```

如果没有配置 Supabase/PostgreSQL，SaaS 模式会拒绝使用隐式本地 JSON，避免在无状态部署平台上丢失公众用户数据。仅当你明确知道自己在单台云服务器上使用持久化数据目录并做好备份时，才可以设置：

```bash
ALLOW_SAAS_LOCAL_JSON=true
```

首次创建管理员：

```bash
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=change-this-password ADMIN_ROLE=super_admin npm run create-admin
```

SaaS 模式下，普通用户注册不会自动成为管理员。管理员必须通过 `npm run create-admin` 创建或更新。

更多步骤见 [DEPLOYMENT.md](./DEPLOYMENT.md) 和 [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)。

## 部署方式

Vercel + Supabase：

1. 把仓库导入 Vercel。
2. 配置 `.env.example` 中的生产环境变量。
3. 运行 Prisma 迁移。
4. 配置 Supabase Storage bucket。
5. 绑定域名。

Docker：

```bash
docker compose up -d --build
```

生成可分发 Web 部署包：

```bash
npm run package:web
```

Ubuntu 云服务器：

```bash
scp 部署包.tar.gz root@服务器IP:/tmp/
scp scripts/install-cloud-ubuntu.sh root@服务器IP:/tmp/
ssh root@服务器IP
chmod +x /tmp/install-cloud-ubuntu.sh
/tmp/install-cloud-ubuntu.sh /tmp/部署包.tar.gz your-domain.com your-email@example.com
```

详细说明见 [docs/CLOUD_SERVER_DEPLOYMENT.md](./docs/CLOUD_SERVER_DEPLOYMENT.md)。

## 数据和隐私

本地模式默认保存到：

```text
.data/ai-cost-housekeeper.json
.data/uploads/
```

公开仓库不会提交 `.data`、`.deploy`、`.env.local`、构建产物、历史部署包或支付二维码。

第一版不保存敏感 API Key。后续如果接入平台用量同步，应使用加密字段保存密钥，不应明文落库、写入日志或暴露给前端。

## 支付二维码

仓库只保留 `public/payment/README.md`。真实微信、支付宝、银行收款图片不要提交到 GitHub。

如果启用手动支付，可以在服务器上自行上传图片，并配置：

```bash
NEXT_PUBLIC_WECHAT_QR_URL=/payment/wechat-qr.png
NEXT_PUBLIC_ALIPAY_QR_URL=/payment/alipay-qr.png
PAYMENT_MODE=manual
```

## 开源与商业化边界

本仓库采用 AGPL-3.0-or-later 许可证，定位为 Community 版。

适合开源的部分：

- 单用户和小团队自托管
- 基础订阅台账
- 基础成本看板
- CSV 导入导出
- 许愿池
- 本地部署和云服务器部署
- SaaS 骨架和二次开发基础

建议作为商业版或增值服务的部分：

- 托管版 SaaS
- 团队版权限和组织管理
- OCR 识别
- 邮箱账单解析
- 各大模型平台 API 用量同步
- 企业成本报告
- 企业微信 / 飞书 / 邮件提醒
- 私有部署、维护和成本优化咨询

更完整的产品路线见 [ROADMAP.md](./ROADMAP.md)。公开 Beta 前请阅读 [docs/PUBLIC_BETA_CHECKLIST.md](./docs/PUBLIC_BETA_CHECKLIST.md)。

## 贡献

欢迎提交 issue、功能建议和 pull request。开始前请阅读 [CONTRIBUTING.md](./CONTRIBUTING.md)。

适合优先贡献的方向：

- 新增 AI 平台和套餐目录
- 补充国内大模型接口适配层
- 改进 CSV 导入容错
- 增加单元测试和 E2E 测试
- 完善 Supabase / PostgreSQL 部署说明
- 增强移动端体验
- 国际化

## 安全

请不要在 issue、PR、截图或日志中提交 API Key、数据库连接串、支付二维码、真实账单、个人邮箱、手机号或企业采购信息。

安全问题请参考 [SECURITY.md](./SECURITY.md)。

## License

AGPL-3.0-or-later. See [LICENSE](./LICENSE).
