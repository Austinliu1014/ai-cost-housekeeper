#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUTPUT_DIR="${ROOT_DIR}/../outputs"
STAMP="$(date +%Y%m%d-%H%M%S)"
PACKAGE_NAME="ai-cost-housekeeper-web-${STAMP}"
STAGING_DIR="${ROOT_DIR}/.deploy/${PACKAGE_NAME}"

cd "${ROOT_DIR}"

echo "==> Building AI Cost Housekeeper"
npm run build

echo "==> Preparing standalone package"
rm -rf "${STAGING_DIR}"
mkdir -p "${STAGING_DIR}"

cp -R .next/standalone/. "${STAGING_DIR}/"
APP_DIR="$(dirname "$(find "${STAGING_DIR}" -name server.js -type f | head -n 1)")"
if [ -z "${APP_DIR}" ] || [ ! -f "${APP_DIR}/server.js" ]; then
  echo "Cannot find standalone server.js" >&2
  exit 1
fi
mkdir -p "${APP_DIR}/.next"
rm -rf "${APP_DIR}/.next/static" "${APP_DIR}/public"
cp -R .next/static "${APP_DIR}/.next/static"
cp -R public "${APP_DIR}/public"
if [ "${INCLUDE_PAYMENT_ASSETS:-false}" != "true" ]; then
  find "${APP_DIR}/public/payment" -maxdepth 1 -type f \( -name "*.png" -o -name "*.jpg" -o -name "*.jpeg" -o -name "*.webp" \) -delete 2>/dev/null || true
fi
cp -R database "${STAGING_DIR}/database"
cp .env.example "${STAGING_DIR}/.env.example"
cp README.md "${STAGING_DIR}/README.md"
cp docs/DEPLOYMENT.md "${STAGING_DIR}/DEPLOYMENT.md"
cp docs/CLOUD_SERVER_DEPLOYMENT.md "${STAGING_DIR}/CLOUD_SERVER_DEPLOYMENT.md"
cp scripts/install-cloud-ubuntu.sh "${STAGING_DIR}/install-cloud-ubuntu.sh"
cp scripts/create-admin.mjs "${STAGING_DIR}/create-admin.mjs"

cat > "${STAGING_DIR}/start.sh" <<'EOF'
#!/usr/bin/env bash
set -euo pipefail

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "${DIR}"

export NODE_ENV="${NODE_ENV:-production}"
export PORT="${PORT:-3000}"
export HOSTNAME="${HOSTNAME:-0.0.0.0}"
export COOKIE_SECURE="${COOKIE_SECURE:-false}"
export AI_COST_DATA_DIR="${AI_COST_DATA_DIR:-${DIR}/../ai-cost-housekeeper-data}"

mkdir -p "${AI_COST_DATA_DIR}/uploads"
PARENT_DIR="$(dirname "${DIR}")"
LEGACY_STORES=()
while IFS= read -r LEGACY_STORE; do
  LEGACY_STORES+=("${LEGACY_STORE}")
done < <(find "${PARENT_DIR}" -maxdepth 3 -path "*/.data/ai-cost-housekeeper.json" -not -path "${DIR}/.data/*" -print 2>/dev/null | sort -r || true)
set +u
node - "${AI_COST_DATA_DIR}/ai-cost-housekeeper.json" "${LEGACY_STORES[@]}" <<'NODE'
const fs = require("fs");
const path = require("path");
const [target, ...sources] = process.argv.slice(2);

function emptyStore() {
  return { users: [], sessions: [], subscriptions: [], settings: {}, wishes: [] };
}

function readStore(file) {
  try {
    if (!file || !fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

const store = readStore(target) || emptyStore();
store.users ||= [];
store.sessions ||= [];
store.subscriptions ||= [];
store.settings ||= {};
store.wishes ||= [];

const userEmails = new Set(store.users.map((user) => user.email).filter(Boolean));
const userIds = new Set(store.users.map((user) => user.id).filter(Boolean));
const sessionIds = new Set(store.sessions.map((session) => session.id).filter(Boolean));
const subscriptionIds = new Set(store.subscriptions.map((item) => item.id).filter(Boolean));
const wishIds = new Set(store.wishes.map((item) => item.id).filter(Boolean));

for (const source of sources) {
  const legacy = readStore(source);
  if (!legacy) continue;
  const addedUserIds = new Set();

  for (const user of legacy.users || []) {
    if (!user?.id || !user?.email || userEmails.has(user.email) || userIds.has(user.id)) continue;
    store.users.push(user);
    userEmails.add(user.email);
    userIds.add(user.id);
    addedUserIds.add(user.id);
  }

  for (const [userId, settings] of Object.entries(legacy.settings || {})) {
    if (!store.settings[userId] && (userIds.has(userId) || addedUserIds.has(userId))) {
      store.settings[userId] = settings;
    }
  }

  for (const session of legacy.sessions || []) {
    if (!session?.id || sessionIds.has(session.id) || !userIds.has(session.userId)) continue;
    store.sessions.push(session);
    sessionIds.add(session.id);
  }

  for (const subscription of legacy.subscriptions || []) {
    if (!subscription?.id || subscriptionIds.has(subscription.id) || !userIds.has(subscription.userId)) continue;
    store.subscriptions.push(subscription);
    subscriptionIds.add(subscription.id);
  }

  for (const wish of legacy.wishes || []) {
    if (!wish?.id || wishIds.has(wish.id)) continue;
    store.wishes.push(wish);
    wishIds.add(wish.id);
  }
}

fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, `${JSON.stringify(store, null, 2)}\n`, "utf8");
NODE
set -u

APP_DIR="$(dirname "$(find "${DIR}" -name server.js -type f | head -n 1)")"
if [ -z "${APP_DIR}" ] || [ ! -f "${APP_DIR}/server.js" ]; then
  echo "未找到 server.js，部署包可能不完整。"
  exit 1
fi

rm -rf "${APP_DIR}/.data"
ln -s "${AI_COST_DATA_DIR}" "${APP_DIR}/.data"

echo "AI 成本管家启动中..."
echo "本机访问: http://127.0.0.1:${PORT}"
echo "局域网访问: http://<你的电脑IP>:${PORT}"
echo "数据目录: ${AI_COST_DATA_DIR}"
echo "停止服务: Ctrl+C"

node "${APP_DIR}/server.js"
EOF

cat > "${STAGING_DIR}/start-local.command" <<'EOF'
#!/usr/bin/env bash
DIR="$(cd "$(dirname "$0")" && pwd)"
cd "${DIR}"
export PORT="${PORT:-3000}"
export HOSTNAME="${HOSTNAME:-0.0.0.0}"
export COOKIE_SECURE="${COOKIE_SECURE:-false}"
export AI_COST_DATA_DIR="${AI_COST_DATA_DIR:-${DIR}/../ai-cost-housekeeper-data}"
mkdir -p "${AI_COST_DATA_DIR}/uploads"
PARENT_DIR="$(dirname "${DIR}")"
LEGACY_STORES=()
while IFS= read -r LEGACY_STORE; do
  LEGACY_STORES+=("${LEGACY_STORE}")
done < <(find "${PARENT_DIR}" -maxdepth 3 -path "*/.data/ai-cost-housekeeper.json" -not -path "${DIR}/.data/*" -print 2>/dev/null | sort -r || true)
set +u
node - "${AI_COST_DATA_DIR}/ai-cost-housekeeper.json" "${LEGACY_STORES[@]}" <<'NODE'
const fs = require("fs");
const path = require("path");
const [target, ...sources] = process.argv.slice(2);

function emptyStore() {
  return { users: [], sessions: [], subscriptions: [], settings: {}, wishes: [] };
}

function readStore(file) {
  try {
    if (!file || !fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

const store = readStore(target) || emptyStore();
store.users ||= [];
store.sessions ||= [];
store.subscriptions ||= [];
store.settings ||= {};
store.wishes ||= [];

const userEmails = new Set(store.users.map((user) => user.email).filter(Boolean));
const userIds = new Set(store.users.map((user) => user.id).filter(Boolean));
const sessionIds = new Set(store.sessions.map((session) => session.id).filter(Boolean));
const subscriptionIds = new Set(store.subscriptions.map((item) => item.id).filter(Boolean));
const wishIds = new Set(store.wishes.map((item) => item.id).filter(Boolean));

for (const source of sources) {
  const legacy = readStore(source);
  if (!legacy) continue;
  const addedUserIds = new Set();

  for (const user of legacy.users || []) {
    if (!user?.id || !user?.email || userEmails.has(user.email) || userIds.has(user.id)) continue;
    store.users.push(user);
    userEmails.add(user.email);
    userIds.add(user.id);
    addedUserIds.add(user.id);
  }

  for (const [userId, settings] of Object.entries(legacy.settings || {})) {
    if (!store.settings[userId] && (userIds.has(userId) || addedUserIds.has(userId))) {
      store.settings[userId] = settings;
    }
  }

  for (const session of legacy.sessions || []) {
    if (!session?.id || sessionIds.has(session.id) || !userIds.has(session.userId)) continue;
    store.sessions.push(session);
    sessionIds.add(session.id);
  }

  for (const subscription of legacy.subscriptions || []) {
    if (!subscription?.id || subscriptionIds.has(subscription.id) || !userIds.has(subscription.userId)) continue;
    store.subscriptions.push(subscription);
    subscriptionIds.add(subscription.id);
  }

  for (const wish of legacy.wishes || []) {
    if (!wish?.id || wishIds.has(wish.id)) continue;
    store.wishes.push(wish);
    wishIds.add(wish.id);
  }
}

fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, `${JSON.stringify(store, null, 2)}\n`, "utf8");
NODE
set -u
APP_DIR="$(dirname "$(find "${DIR}" -name server.js -type f | head -n 1)")"
if [ -z "${APP_DIR}" ] || [ ! -f "${APP_DIR}/server.js" ]; then
  echo "未找到 server.js，部署包可能不完整。"
  exit 1
fi
rm -rf "${APP_DIR}/.data"
ln -s "${AI_COST_DATA_DIR}" "${APP_DIR}/.data"
open "http://127.0.0.1:${PORT}" >/dev/null 2>&1 || true
node "${APP_DIR}/server.js"
EOF

cat > "${STAGING_DIR}/README-FIRST.txt" <<'EOF'
AI 成本管家部署包

1. 安装 Node.js 20 或 22。
2. 打开终端，进入本目录。
3. 运行：
   ./start.sh
4. 浏览器打开：
   http://127.0.0.1:3000

给同一局域网的人使用：
1. 启动后不要关闭终端。
2. 查询本机 IP，例如 192.168.1.23。
3. 对方打开 http://192.168.1.23:3000。

数据保存位置：
默认保存在部署目录同级的共享目录：
../ai-cost-housekeeper-data/ai-cost-housekeeper.json
../ai-cost-housekeeper-data/uploads/

后续更新新版部署包时，只要放在同一个父目录下启动，会继续使用这个共享数据目录。
如需自定义数据目录：
AI_COST_DATA_DIR=/你的/数据目录 ./start.sh
EOF

chmod +x "${STAGING_DIR}/start.sh" "${STAGING_DIR}/start-local.command" "${STAGING_DIR}/install-cloud-ubuntu.sh" "${STAGING_DIR}/create-admin.mjs"

echo "==> Creating archive"
mkdir -p "${OUTPUT_DIR}"
tar -czf "${OUTPUT_DIR}/${PACKAGE_NAME}.tar.gz" -C "${ROOT_DIR}/.deploy" "${PACKAGE_NAME}"

echo "Package created:"
echo "${OUTPUT_DIR}/${PACKAGE_NAME}.tar.gz"
echo "Expanded package:"
echo "${STAGING_DIR}"
