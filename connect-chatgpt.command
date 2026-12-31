#!/bin/bash
set -euo pipefail
umask 077
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
bridge_install_dir="${FIGMA_BRIDGE_INSTALL_DIR:-$HOME/.figma-local-bridge}"
if [ ! -f "$bridge_install_dir/runtime.json" ]; then
  echo '请先运行 install.command。'
  exit 1
fi
if ! command -v tunnel-client >/dev/null 2>&1; then
  if command -v brew >/dev/null 2>&1; then
    brew install openai/tools/tunnel-client
  else
    echo '需要 OpenAI 官方 tunnel-client。macOS 安装命令：brew install openai/tools/tunnel-client'
    echo '官方说明：https://github.com/openai/tunnel-client#install-with-homebrew'
    echo '安装后重新运行本脚本。'
    exit 1
  fi
fi
echo '请在 OpenAI Platform 的 Tunnels 页面创建或选择一个关联到当前 ChatGPT 工作区的隧道。'
echo 'https://platform.openai.com/settings/organization/tunnels'
echo '需要 Tunnels Read + Use 权限的 runtime API key；不要在聊天中发送密钥。'
read -r -p '粘贴完整 tunnel_id：' CONTROL_PLANE_TUNNEL_ID
if [ -z "$CONTROL_PLANE_TUNNEL_ID" ] || [[ "$CONTROL_PLANE_TUNNEL_ID" =~ [[:space:]] ]]; then
  echo '隧道 ID 为空或含空白，停止。'
  exit 1
fi
read -r -s -p '在本机粘贴 runtime API key（隐藏输入，仅用于此次运行）：' CONTROL_PLANE_API_KEY
echo
if [ -z "$CONTROL_PLANE_API_KEY" ]; then echo '密钥为空，停止。'; exit 1; fi
export CONTROL_PLANE_TUNNEL_ID CONTROL_PLANE_API_KEY
IFS= read -r bridge_node < "$bridge_install_dir/node-path"
MCP_COMMAND="$("$bridge_node" -e 'const q=s=>"\u0027"+s.replaceAll("\u0027","\u0027\\\u0027\u0027")+"\u0027"; console.log(process.argv.slice(1).map(q).join(" "))' "$bridge_node" "$bridge_install_dir/runner.mjs")"
export MCP_COMMAND
trap 'unset CONTROL_PLANE_API_KEY' EXIT
tunnel-client doctor --explain
echo '将保持隧道运行。现在到 ChatGPT → Plugins → + → Add custom MCP server，Connection 选择 Tunnel，并选择同一个隧道。'
echo '名称填 Figma Local Bridge。创建并安装后，在聊天中 @ 该插件。保持本终端与 Figma 插件窗口打开。'
tunnel-client run
