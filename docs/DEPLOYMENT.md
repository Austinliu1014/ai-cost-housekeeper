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

## 修改项目

如果你要继续修改源码，直接改 `src/` 下的文件，然后运行：

```bash
npm run dev -- --hostname 127.0.0.1 --port 3000
```

开发完成后重新打包：

```bash
./scripts/package-web.sh
```
