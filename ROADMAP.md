# Roadmap

AI 成本管家的路线遵循一个原则：先把 AI 成本看清楚，再做自动化同步、优化建议和团队治理。

## Phase 1: Community MVP

状态：已基本完成。

- 邮箱注册登录
- 本地单用户模式
- 订阅台账
- 平台类型和平台名称目录
- 套餐和订阅类型预设
- AI Token、API 费用、余额和额度字段
- 成本统计看板
- 月度报告
- 即将到期和闲置订阅列表
- CSV 导入导出
- 许愿池
- PWA 和响应式页面
- SaaS 价格页、会员、订单和管理员审核骨架

## Phase 2: Open Source Readiness

状态：进行中。

- 公开 README
- AGPL-3.0-or-later License
- 贡献指南
- 安全说明
- GitHub Actions CI
- issue / PR 模板
- 隐私文件和支付二维码忽略规则
- 一键 Docker / Vercel / 云服务器部署文档
- 示例数据和在线 Demo

## Phase 3: Hosted SaaS

目标：让非技术用户拿到链接即可注册使用。

- Supabase PostgreSQL 生产落库
- Supabase Storage 私有文件存储
- 邮件验证和密码重置
- 管理员后台完善
- 手动支付流程稳定化
- 用户协议、隐私政策、会员协议、数据安全页面完善
- 公开 Demo 和官网落地页
- 基础付费套餐

## Phase 4: AI Cost Automation

目标：减少人工录入，提升成本分析价值。

- OCR 账单识别
- 邮箱账单解析
- OpenAI 用量同步
- Claude / Anthropic 用量同步
- Gemini / Google AI Studio 用量同步
- OpenRouter 用量同步
- SiliconFlow、302.AI、中转站余额同步
- 国内大模型平台用量同步适配层
- 汇率自动更新
- 到期、余额、预算邮件提醒

## Phase 5: Team and Enterprise

目标：面向工作室、创业团队、AI 咨询公司和企业 AI 使用部门。

- 团队、成员、部门
- 成员费用归属
- 团队预算管理
- 工具采购清单
- 费用分摊和导出
- 企业微信 / 飞书机器人提醒
- 审计日志
- 私有部署脚本
- 数据备份和恢复

## Phase 6: Optimization Intelligence

目标：从“记录成本”升级为“优化成本”。

- 订阅保留/取消/降级建议
- 重复工具识别
- 低频高成本识别
- 下月预算建议
- AI 工具替代方案推荐
- 模型成本对比
- 按任务、成员、平台、模型维度生成成本价值报告

## Open Core Boundary

Community 版优先保持：

- 自托管可用
- 基础成本台账完整
- 个人和小团队能独立运行
- 数据可导入导出
- 代码结构便于二次开发

商业版或增值服务可以围绕：

- 托管 SaaS
- 团队版
- 私有部署
- 企业成本诊断
- OCR / 邮箱 / API 自动同步
- 高级报告和治理能力
