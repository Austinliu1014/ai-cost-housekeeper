# Contributing

感谢你关注 AI 成本管家。这个项目的目标是成为一个面向 AI 重度用户、独立开发者和小团队的开源 AI 成本管理系统。

## 适合贡献的方向

- 新增 AI 平台、套餐、模型和使用工具目录
- 改进订阅录入、筛选、排序、导入导出体验
- 增强移动端和 PWA 体验
- 补充 OpenAI、Claude、Gemini、OpenRouter、SiliconFlow、302.AI、火山、阿里、腾讯、百度、智谱、月之暗面等接口适配结构
- 增加测试覆盖
- 完善 Docker、Vercel、Supabase、Ubuntu 云服务器部署文档
- 改进安全、权限、上传文件和数据隔离逻辑

## 开发流程

1. Fork 仓库。
2. 创建功能分支。
3. 安装依赖：

```bash
npm install
```

4. 复制环境变量：

```bash
cp .env.example .env.local
```

5. 本地开发建议使用：

```bash
DEPLOY_MODE=local
COOKIE_SECURE=false
npm run dev
```

6. 提交前运行：

```bash
npm run build
```

## 提交规范

Commit message 建议使用简短动词开头：

```text
add platform catalog entries
fix csv import validation
improve mobile dashboard layout
docs update cloud deployment guide
```

## Pull Request 要求

PR 请说明：

- 改了什么
- 为什么需要这个改动
- 是否影响已有数据结构或环境变量
- 如何验证
- 是否涉及用户隐私、上传文件、支付、鉴权或管理员权限

涉及安全和隐私的改动，请优先补充测试或说明风险边界。

## 不要提交

- `.env`、`.env.local`、数据库连接串、API Key
- `.data` 用户数据
- `.deploy` 历史部署包
- 真实支付二维码
- 真实账单、付款截图、发票、手机号、邮箱列表
- `node_modules`、`.next`、`*.tar.gz` 等构建产物

## 许可证

贡献代码默认按本仓库的 AGPL-3.0-or-later 许可证发布。
