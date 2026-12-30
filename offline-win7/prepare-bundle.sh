#!/usr/bin/env bash
set -euo pipefail

# Run this on your laptop (Linux/macOS/WSL) to build a clean, ready-to-copy
# offline folder for a Windows 7 PC (NO dev database included).

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
OUT_DIR="${ROOT_DIR}/KapdaGhar-Win7-Bundle"

echo "==> Cleaning previous bundle at: ${OUT_DIR}"
rm -rf "${OUT_DIR}"
mkdir -p "${OUT_DIR}/KapdaGhar/frontend"
mkdir -p "${OUT_DIR}/KapdaGhar/server"
mkdir -p "${OUT_DIR}/KapdaGhar/data"
mkdir -p "${OUT_DIR}/installers"

echo "==> Building offline frontend (Chrome 109 target, same-origin API)..."
(
  cd "${ROOT_DIR}/apps/desktop-ui"
  VITE_API_URL="" VITE_OFFLINE="true" npm run build
)

echo "==> Copying frontend dist..."
cp -r "${ROOT_DIR}/apps/desktop-ui/dist/"* "${OUT_DIR}/KapdaGhar/frontend/"

echo "==> Copying server source (excluding node_modules and any dev DB)..."
cp -r "${ROOT_DIR}/apps/server/src" "${OUT_DIR}/KapdaGhar/server/src"

echo "==> Writing Windows 7 compatible server/package.json (Express 4 for Node 12/13)..."
cat > "${OUT_DIR}/KapdaGhar/server/package.json" <<'EOF'
{
  "name": "kapdaghar-server-offline",
  "version": "1.0.0",
  "private": true,
  "main": "src/index.js",
  "scripts": {
    "start": "node src/index.js"
  },
  "dependencies": {
    "cors": "2.8.5",
    "express": "4.21.2",
    "sqlite3": "5.1.7"
  }
}
EOF

echo "==> Copying Windows 7 launcher scripts..."
cp "${ROOT_DIR}/offline-win7/start-kapdaghar.bat" "${OUT_DIR}/KapdaGhar/"
cp "${ROOT_DIR}/offline-win7/launch-hidden.vbs" "${OUT_DIR}/KapdaGhar/"
cp "${ROOT_DIR}/offline-win7/stop-kapdaghar.bat" "${OUT_DIR}/KapdaGhar/"
cp "${ROOT_DIR}/offline-win7/backup-db.bat" "${OUT_DIR}/KapdaGhar/"
cp "${ROOT_DIR}/offline-win7/create-desktop-shortcut.vbs" "${OUT_DIR}/KapdaGhar/"

echo ""
echo "DONE! Bundle created at:"
echo "  ${OUT_DIR}"
echo ""
echo "Next steps:"
echo "  1. Download Windows 7 offline installers into ${OUT_DIR}/installers/:"
echo "     - Node.js v12.22.12 (64-bit): https://nodejs.org/dist/v12.22.12/node-v12.22.12-x64.msi"
echo "     - Chrome 109 offline installer (64-bit) — see docs/WINDOWS7_OFFLINE_SETUP.md"
echo "  2. Copy ${OUT_DIR} to a NORMAL pendrive (NOT bootable!)."
echo "  3. Follow docs/WINDOWS7_OFFLINE_SETUP.md on the Windows 7 PC."
echo "     A brand-new empty data\\kapdaghar.db will be created on first launch."
