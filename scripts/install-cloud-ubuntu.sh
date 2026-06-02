#!/usr/bin/env bash
set -euo pipefail

PACKAGE_PATH="${1:-}"
DOMAIN="${2:-}"
LETSENCRYPT_EMAIL="${3:-}"

APP_ROOT="/opt/ai-cost-housekeeper"
APP_DIR="${APP_ROOT}/app"
DATA_DIR="/var/lib/ai-cost-housekeeper"
SERVICE_USER="ai-cost-housekeeper"
PORT="3015"
COOKIE_SECURE="false"
DEPLOY_MODE="${DEPLOY_MODE:-local}"
ALLOW_SAAS_LOCAL_JSON="${ALLOW_SAAS_LOCAL_JSON:-false}"

if [ "$(id -u)" -ne 0 ]; then
  echo "请用 root 或 sudo 运行。"
  exit 1
fi

if [ -z "${PACKAGE_PATH}" ] || [ ! -f "${PACKAGE_PATH}" ]; then
  echo "用法：$0 /tmp/ai-cost-housekeeper-web-xxxx.tar.gz [域名] [HTTPS邮箱]"
  exit 1
fi

if [ -n "${LETSENCRYPT_EMAIL}" ]; then
  COOKIE_SECURE="true"
fi

echo "==> 安装系统依赖"
apt-get update
apt-get install -y ca-certificates curl tar nginx

if ! command -v node >/dev/null 2>&1 || [ "$(node -v | sed 's/^v//' | cut -d. -f1)" -lt 20 ]; then
  echo "==> 安装 Node.js 22"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

echo "==> 准备运行用户和目录"
if ! id "${SERVICE_USER}" >/dev/null 2>&1; then
  useradd --system --home "${APP_ROOT}" --shell /usr/sbin/nologin "${SERVICE_USER}"
fi

mkdir -p "${APP_ROOT}" "${DATA_DIR}/uploads"
chown -R "${SERVICE_USER}:${SERVICE_USER}" "${DATA_DIR}"

echo "==> 解压应用"
TMP_DIR="$(mktemp -d)"
tar -xzf "${PACKAGE_PATH}" -C "${TMP_DIR}"
EXTRACTED_DIR="$(find "${TMP_DIR}" -mindepth 1 -maxdepth 1 -type d | head -n 1)"
if [ -z "${EXTRACTED_DIR}" ]; then
  echo "部署包格式不正确，未找到应用目录。"
  exit 1
fi

rm -rf "${APP_DIR}.new"
mkdir -p "${APP_DIR}.new"
cp -R "${EXTRACTED_DIR}/." "${APP_DIR}.new/"
chmod +x "${APP_DIR}.new/start.sh" "${APP_DIR}.new/start-local.command" 2>/dev/null || true
rm -rf "${APP_DIR}.old"
if [ -d "${APP_DIR}" ]; then
  mv "${APP_DIR}" "${APP_DIR}.old"
fi
mv "${APP_DIR}.new" "${APP_DIR}"
chown -R root:root "${APP_DIR}"
rm -rf "${TMP_DIR}"

echo "==> 写入 systemd 服务"
cat > /etc/systemd/system/ai-cost-housekeeper.service <<EOF
[Unit]
Description=AI Cost Housekeeper
After=network.target

[Service]
Type=simple
User=${SERVICE_USER}
Group=${SERVICE_USER}
WorkingDirectory=${APP_DIR}
Environment=NODE_ENV=production
Environment=PORT=${PORT}
Environment=HOSTNAME=127.0.0.1
Environment=COOKIE_SECURE=${COOKIE_SECURE}
Environment=DEPLOY_MODE=${DEPLOY_MODE}
Environment=ALLOW_SAAS_LOCAL_JSON=${ALLOW_SAAS_LOCAL_JSON}
Environment=AI_COST_DATA_DIR=${DATA_DIR}
ExecStart=/bin/bash ${APP_DIR}/start.sh
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable ai-cost-housekeeper
systemctl restart ai-cost-housekeeper

echo "==> 配置 Nginx"
SERVER_NAME="_"
if [ -n "${DOMAIN}" ]; then
  SERVER_NAME="${DOMAIN}"
fi

cat > /etc/nginx/sites-available/ai-cost-housekeeper <<EOF
server {
    listen 80;
    server_name ${SERVER_NAME};
    client_max_body_size 30m;

    location / {
        proxy_pass http://127.0.0.1:${PORT};
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
EOF

ln -sf /etc/nginx/sites-available/ai-cost-housekeeper /etc/nginx/sites-enabled/ai-cost-housekeeper
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

if [ -n "${DOMAIN}" ] && [ -n "${LETSENCRYPT_EMAIL}" ]; then
  echo "==> 申请 HTTPS 证书"
  apt-get install -y certbot python3-certbot-nginx
  certbot --nginx -d "${DOMAIN}" --email "${LETSENCRYPT_EMAIL}" --agree-tos --non-interactive --redirect
  systemctl restart ai-cost-housekeeper
fi

echo "==> 健康检查"
for i in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:${PORT}/api/auth/session" >/dev/null; then
    break
  fi
  sleep 1
  if [ "$i" = "30" ]; then
    echo "服务未正常启动，请查看：journalctl -u ai-cost-housekeeper -e"
    exit 1
  fi
done

echo
echo "部署完成。"
if [ -n "${DOMAIN}" ] && [ -n "${LETSENCRYPT_EMAIL}" ]; then
  echo "访问地址：https://${DOMAIN}"
elif [ -n "${DOMAIN}" ]; then
  echo "访问地址：http://${DOMAIN}"
else
  PUBLIC_IP="$(curl -fsS https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')"
  echo "访问地址：http://${PUBLIC_IP}"
fi
echo "应用目录：${APP_DIR}"
echo "数据目录：${DATA_DIR}"
echo "查看日志：journalctl -u ai-cost-housekeeper -f"
