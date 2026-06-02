# Public Beta Checklist

面向陌生用户公开注册前，请先完成这份检查。

## 必须完成

- [ ] 生产环境使用 HTTPS。
- [ ] `DEPLOY_MODE=saas`。
- [ ] 配置 Supabase/PostgreSQL：`NEXT_PUBLIC_SUPABASE_URL`、`SUPABASE_SERVICE_ROLE_KEY`、`DATABASE_URL`。
- [ ] 不使用无状态平台上的本地 JSON 存储。
- [ ] 如果单台云服务器小范围 Beta 使用本地 JSON，必须显式设置 `ALLOW_SAAS_LOCAL_JSON=true`，并配置持久数据目录和每日备份。
- [ ] 使用 `npm run create-admin` 创建管理员。
- [ ] 确认首个普通注册用户不会自动成为管理员。
- [ ] 配置强随机 `AUTH_SECRET`。
- [ ] `COOKIE_SECURE=true`。
- [ ] 关闭演示账号：`ENABLE_DEMO_LOGIN=false`、`NEXT_PUBLIC_ENABLE_DEMO_LOGIN=false`。
- [ ] 注册、登录、上传、许愿池入口具备限流或审核策略。
- [ ] 真实支付前接入验签回调，或明确标注“人工审核测试”。
- [ ] 付款二维码、账单截图、数据库连接串、API Key 不进入 GitHub。

## 建议完成

- [ ] 启用 GitHub Actions CI。
- [ ] 配置邮件服务，用于邮箱验证、找回密码和到期提醒。
- [ ] 建立数据库和上传文件备份机制。
- [ ] 增加管理员删除/隐藏许愿池内容能力。
- [ ] 增加用户数据导出和删除流程。
- [ ] 上线只读 Demo 或演示账号，避免真实用户数据混入演示环境。

## 当前版本边界

Community v0.1.x 适合：

- 自托管
- 小范围 Beta
- 开源二次开发
- 产品验证和演示

暂不建议直接用于：

- 大规模公众 SaaS
- 正式自动扣款
- 保存高敏感账单和企业采购数据
- 无备份的生产环境
