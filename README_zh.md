# Figma 本地插件桥接配置包

方案：Figma Console MCP 1.44.2 + Figma Desktop Bridge。适用于 macOS；需要 Node.js 22.13+ 或 24+，建议 Node.js 24 LTS，以及 Figma 桌面端。

本包已准备安装脚本和连接检查，但尚未在你的电脑上安装，也未连接或改动你的 Figma 文件。

## 1. 安装与配置

解压后，在“终端”中输入 `bash `（后面留一个空格），把 `install.command` 拖进去，再按回车。脚本会让你选择当前 ChatGPT、Codex 本地客户端或 Cursor。

脚本把固定版本 MCP 安装到 `~/.figma-local-bridge`，核对随附 npm 包的 SHA-512 完整性，并准备插件文件。npm 依赖需要联网下载。选择 Codex 或 Cursor 时，脚本会先备份原配置，再添加桥接配置；原有官方 Figma 连接不会被移除。客户端需重启加载。

没有 Node.js 时先从 https://nodejs.org/en/download 安装，再运行脚本。脚本不会自动安装 Node.js、修改系统安全设置或申请管理员权限。

## 2. 在 Figma 导入插件

1. 使用 Figma 桌面端打开你的“悦侨通”文件。
2. 打开 Plugins → Development → Import plugin from manifest。
3. 在文件选择框按 ⌘⇧G，粘贴 `~/.figma-console-mcp/plugin/manifest.json`。
4. 导入后运行 Figma Desktop Bridge，保持插件窗口打开。
5. 终端运行 `bash ~/.figma-local-bridge/check.command`。脚本会等待最多两分钟供插件连接。

`Local · ready` 和检查脚本的“桥接读取成功”才表示本机 MCP 与插件已连通。检查只读当前文件名称、页面与选中图层，不改动画布；结束时会关闭检查服务器。后续由正式 MCP 客户端或隧道启动并保持服务器。

## 3. 在当前 ChatGPT 使用本地 MCP

当前 ChatGPT 的云端会话需要自定义 MCP 接入路径；写入本地 Codex/Cursor 配置不会改变这个会话。这里采用 OpenAI Secure MCP Tunnel，让 MCP 和 Figma 插件仍运行在你的电脑上。

1. 在 https://platform.openai.com/settings/organization/tunnels 创建或选择隧道，关联到本次使用的 ChatGPT 工作区。创建需要 Tunnels Read + Manage；使用需要 Read + Use。账号必须能添加自定义 MCP。
2. 准备具有 Tunnels Read + Use 的 runtime API key。它是 OpenAI 隧道凭证，不是 Figma Token；只在本机输入。
3. 运行 `bash ~/.figma-local-bridge/connect-chatgpt.command`。脚本在存在 Homebrew 时按官方方式安装 `tunnel-client`，让你输入隧道 ID 和隐藏的密钥，检查环境，然后保持隧道运行。密钥不会写入本包或配置文件。
4. ChatGPT → Plugins → + → Add custom MCP server，名称填 `Figma Local Bridge`，Connection 选择 Tunnel，选同一个隧道。对于这个无单独 OAuth 的私有 stdio 服务，选择 No authentication；访问仍由所选隧道授权控制。完成界面上的风险提示、创建和安装。
5. 在新消息里 @ 新插件，并发送下面的验证请求。请保持终端和 Figma 插件窗口打开。只有 ChatGPT 实际工具调用成功后，才能认为当前会话接入完成。

没有隧道入口或权限时，不能把 localhost 地址直接填给云端会话冒充已连接。可使用你已有的 Codex 本地客户端或 Cursor；再次运行安装脚本，选择对应客户端即可。

## 验证请求

> 使用 Figma Local Bridge 的 figma_get_status（probe:true）验证实时连接，再使用 figma_execute 只读取当前文件名、当前页面名称和选中图层。不要调用官方 Figma MCP，也不要调用 REST API 工具，不修改画布。

读取通过后，可以在目标文件的空白位置做一次临时创建、读取再删除的写入验证，确认只移除本次测试节点，并返回节点 ID。此包不会自动执行写入测试。

## 额度与使用范围

当前文件的 Plugin API 读取、原生图层编辑和插件截图可通过桥接完成。本包的运行器清空 Figma REST Token，避免依赖已耗尽的 REST 调用。这个方案不会重置、增加或取消官方 MCP/REST 的额度；跨文件 REST 查询、云端接口功能仍受原有额度和权限约束。账号和文件本身的编辑权限仍然适用。

## 文件和排查

- `install.command` / `setup.mjs`：固定版本安装、配置生成和可选客户端配置合并。
- `check.command` / `check.mjs`：实际 MCP 握手、插件实时探测、只读文件检查。
- `runner.mjs`：供 MCP 客户端/隧道启动服务的本地运行器。
- `connect-chatgpt.command`：在你自己的电脑上连接 OpenAI Secure MCP Tunnel。
- `connection-report.json`：连接检查成功后保存在安装目录；包含文件名、页面和选中图层信息，分享前可自行检查。

插件持续扫描时，确认客户端或检查脚本正在运行；导入后插件版本不对时，重新导入同一路径的 manifest。不要关闭系统安全功能或公开本机端口。

## 上游与许可

- Figma Console MCP / Desktop Bridge：https://github.com/southleft/figma-console-mcp
- 上游安装说明：https://github.com/southleft/figma-console-mcp/blob/main/docs/setup.md
- OpenAI 自定义 MCP：https://developers.openai.com/api/docs/guides/custom-mcp-server
- OpenAI Secure MCP Tunnel：https://developers.openai.com/api/docs/guides/secure-mcp-tunnels
- 官方 tunnel-client：https://github.com/openai/tunnel-client

随附 `figma-console-mcp-1.44.2.tgz` 为 npm 注册表发布原包，MIT 许可；上游许可随包提供。
