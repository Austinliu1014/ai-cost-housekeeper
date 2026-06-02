# AI 成本管家部署说明

这个项目包含登录、上传、CSV 导入导出和 API 路由，因此不是纯静态网页，必须以 Web 服务方式运行。

## 方式一：本机长期使用

```bash
cd /Users/mac/工具/Codex/ai-cost-housekeeper
./scripts/start-production.sh
```

打开：

```text
http://127.0.0.1:3000
```

## 方式二：生成可分发部署包

```bash
cd /Users/mac/工具/Codex/ai-cost-housekeeper
./scripts/package-web.sh
```

生成的压缩包在：

```text
/Users/mac/工具/Codex/outputs/
```

别人拿到后解压，进入目录运行：

```bash
./start.sh
```

## 方式三：Docker 部署

```bash
cd /Users/mac/工具/Codex/ai-cost-housekeeper
docker compose up -d --build
```

打开：

```text
http://127.0.0.1:3000
```

局域网访问时，把 `127.0.0.1` 换成部署电脑的 IP。

## 方式四：公网服务器部署

推荐使用 Ubuntu + systemd + Nginx 部署，详细步骤见：

```text
docs/CLOUD_SERVER_DEPLOYMENT.md
```

一键脚本：

```bash
scripts/install-cloud-ubuntu.sh
```

## 数据位置

默认数据保存在：

```text
.data/ai-cost-housekeeper.json
.data/uploads/
```

请定期备份 `.data`。Docker 模式下，数据映射到项目根目录的 `data/`。

## SaaS 持久化要求

`DEPLOY_MODE=saas` 面向多人注册使用，默认要求配置 Supabase/PostgreSQL：

```bash
NEXT_PUBLIC_SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
DATABASE_URL=
```

如果未配置 Supabase/PostgreSQL，应用会拒绝隐式使用本地 JSON，避免在 Vercel 等无状态平台上丢失用户数据。

如果你是在单台云服务器上做小范围 Beta，并且已经把数据目录映射到持久磁盘，可以显式允许本地 JSON：

```bash
ALLOW_SAAS_LOCAL_JSON=true
AI_COST_DATA_DIR=/var/lib/ai-cost-housekeeper
```

生产公开注册前，建议优先使用 Supabase/PostgreSQL。

## 管理员创建

SaaS 模式下普通用户注册不会自动成为管理员。首次部署后请运行：

```bash
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD=请换成强密码 ADMIN_ROLE=super_admin npm run create-admin
```

## 修改项目

如果你要继续修改源码，直接改 `src/` 下的文件，然后运行：

```bash
npm run dev -- --hostname 127.0.0.1 --port 3000
```

开发完成后重新打包：

```bash
./scripts/package-web.sh
```
