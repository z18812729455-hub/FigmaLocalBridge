#!/bin/bash
set -euo pipefail
bridge_install_dir="${FIGMA_BRIDGE_INSTALL_DIR:-$HOME/.figma-local-bridge}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
IFS= read -r bridge_node < "$bridge_install_dir/node-path"
exec "$bridge_node" "$bridge_install_dir/check.mjs" "$@"
