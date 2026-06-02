# AI 成本管家云服务器部署

适用于阿里云、腾讯云、华为云、火山云、AWS、DigitalOcean 等普通 Ubuntu 云服务器。

## 服务器最低建议

- 系统：Ubuntu 22.04 LTS 或 Ubuntu 24.04 LTS
- 配置：1 核 1G 可跑，建议 2 核 2G 起
- 端口：开放 `80`、`443`
- 域名：建议准备一个域名，例如 `ai-cost.example.com`

默认安装为本地单用户模式，适合个人、小团队先用。多人公网 Beta 可以切换 SaaS 模式，但必须明确选择持久化方式。多人长期公网使用时，建议切换 PostgreSQL / Supabase。

## 本机生成部署包

在你的 Mac 上执行：

```bash
cd /Users/mac/工具/Codex/ai-cost-housekeeper
npm run package:web
```

最新部署包会生成在：

```text
/Users/mac/工具/Codex/outputs/
```

例如：

```text
/Users/mac/工具/Codex/outputs/ai-cost-housekeeper-web-20260515-142217.tar.gz
```

## 上传到服务器

把下面命令里的 `服务器IP` 换成你的云服务器公网 IP：

```bash
scp /Users/mac/工具/Codex/outputs/ai-cost-housekeeper-web-20260515-142217.tar.gz root@服务器IP:/tmp/
```

如果服务器不允许 root 登录，就换成你的用户名，然后登录后再 `sudo -i`。

## 登录服务器

```bash
ssh root@服务器IP
```

## 一键安装

先把安装脚本上传到服务器：

```bash
scp /Users/mac/工具/Codex/ai-cost-housekeeper/scripts/install-cloud-ubuntu.sh root@服务器IP:/tmp/
```

在服务器上执行：

```bash
chmod +x /tmp/install-cloud-ubuntu.sh
/tmp/install-cloud-ubuntu.sh /tmp/ai-cost-housekeeper-web-20260515-142217.tar.gz
```

如果你要让外部用户注册登录，并且暂时使用单台云服务器本地 JSON 持久化做小范围 Beta：

```bash
DEPLOY_MODE=saas ALLOW_SAAS_LOCAL_JSON=true /tmp/install-cloud-ubuntu.sh /tmp/ai-cost-housekeeper-web-20260515-142217.tar.gz ai-cost.example.com your-email@example.com
```

说明：这种方式必须备份 `/var/lib/ai-cost-housekeeper`。正式公众 SaaS 更建议使用 Supabase/PostgreSQL。

如果你有域名：

```bash
/tmp/install-cloud-ubuntu.sh /tmp/ai-cost-housekeeper-web-20260515-142217.tar.gz ai-cost.example.com
```

如果你有域名并且想自动申请 HTTPS：

```bash
/tmp/install-cloud-ubuntu.sh /tmp/ai-cost-housekeeper-web-20260515-142217.tar.gz ai-cost.example.com your-email@example.com
```

## 访问地址

没有域名时：

```text
http://服务器IP
```

有域名时：

```text
https://ai-cost.example.com
```

## 常用运维命令

查看状态：

```bash
systemctl status ai-cost-housekeeper --no-pager
```

重启：

```bash
systemctl restart ai-cost-housekeeper
```

查看日志：

```bash
journalctl -u ai-cost-housekeeper -f
```

创建管理员：

```bash
cd /opt/ai-cost-housekeeper/app
sudo -u ai-cost-housekeeper env \
  AI_COST_DATA_DIR=/var/lib/ai-cost-housekeeper \
  DEPLOY_MODE=saas \
  ALLOW_SAAS_LOCAL_JSON=true \
  ADMIN_EMAIL=admin@example.com \
  ADMIN_PASSWORD=请换成强密码 \
  ADMIN_ROLE=super_admin \
  node create-admin.mjs
```

查看 Nginx：

```bash
nginx -t
systemctl status nginx --no-pager
```

## 数据位置

云服务器上的用户、订阅、许愿池、上传文件默认保存在：

```text
/var/lib/ai-cost-housekeeper/
```

重点备份：

```text
/var/lib/ai-cost-housekeeper/ai-cost-housekeeper.json
/var/lib/ai-cost-housekeeper/uploads/
```

手动备份：

```bash
tar -czf /root/ai-cost-housekeeper-backup-$(date +%F).tar.gz -C /var/lib ai-cost-housekeeper
```

恢复时：

```bash
systemctl stop ai-cost-housekeeper
tar -xzf /root/ai-cost-housekeeper-backup-YYYY-MM-DD.tar.gz -C /var/lib
systemctl start ai-cost-housekeeper
```

## 更新版本

重新在本机打包并上传新包，然后服务器上再次运行：

```bash
/tmp/install-cloud-ubuntu.sh /tmp/新的部署包.tar.gz ai-cost.example.com your-email@example.com
```

安装脚本只替换应用程序，不会删除 `/var/lib/ai-cost-housekeeper` 里的业务数据。

## 云服务器安全注意事项

- 不要把服务器 root 密码发给别人。
- 云厂商安全组至少开放 `80`、`443`，SSH `22` 只给自己 IP 更好。
- 如果只是 IP 访问，没有 HTTPS，登录 Cookie 会按 HTTP 模式运行。
- 如果启用 HTTPS，服务会自动把 `COOKIE_SECURE=true` 写入 systemd。
- API Key 后续如接入同步功能，必须使用加密存储，不能明文写入 JSON 或日志。
