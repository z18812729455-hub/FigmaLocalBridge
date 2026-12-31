#!/bin/bash
set -euo pipefail
umask 077
bridge_bundle_dir="$(cd "$(dirname "$0")" && pwd)"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1 || ! command -v npm >/dev/null 2>&1; then
  echo '请先从 https://nodejs.org/en/download 安装 Node.js 24 LTS，再运行本脚本。'
  exit 1
fi
node -e 'const [a,b]=process.versions.node.split(".").map(Number); if (a < 22 || (a === 22 && b < 13) || a === 23) { console.error("需要 Node.js 22.13+ 或 24+，建议 24 LTS。"); process.exit(1); }'
node "$bridge_bundle_dir/setup.mjs" "$@"
