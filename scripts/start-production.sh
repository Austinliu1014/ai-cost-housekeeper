#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "${ROOT_DIR}"

export NODE_ENV="${NODE_ENV:-production}"
export PORT="${PORT:-3000}"
export HOSTNAME="${HOSTNAME:-0.0.0.0}"
export COOKIE_SECURE="${COOKIE_SECURE:-false}"
export AI_COST_DATA_DIR="${AI_COST_DATA_DIR:-${ROOT_DIR}/.data}"

if [ ! -d ".next/standalone" ] || ! find .next/standalone -name server.js -type f | grep -q .; then
  echo "未发现 standalone 生产包，开始构建..."
  npm run build
fi

APP_DIR="$(dirname "$(find .next/standalone -name server.js -type f | head -n 1)")"
if [ -z "${APP_DIR}" ] || [ ! -f "${APP_DIR}/server.js" ]; then
  echo "未找到 standalone server.js。"
  exit 1
fi

mkdir -p "${APP_DIR}/.next" "${AI_COST_DATA_DIR}/uploads"
rm -rf "${APP_DIR}/.next/static" "${APP_DIR}/public" "${APP_DIR}/.data"
cp -R .next/static "${APP_DIR}/.next/static"
cp -R public "${APP_DIR}/public"
ln -s "${AI_COST_DATA_DIR}" "${APP_DIR}/.data"

echo "AI 成本管家生产模式启动中..."
echo "本机访问: http://127.0.0.1:${PORT}"
echo "局域网访问: http://<你的电脑IP>:${PORT}"
echo "数据目录: ${AI_COST_DATA_DIR}"

node "${APP_DIR}/server.js"
