# 交付前检查

2026-10-28，在云端 Linux 工作区、Node.js v24.22.1 下完成：

- 随附上游 npm 原包 SHA-512 与注册表 SRI 一致。
- 安装脚本及两个操作脚本通过 Bash 语法检查。
- 三个 JavaScript 模块通过 Node.js 语法检查。
- 固定版本本地安装成功；插件 manifest 文件生成成功。
- 使用真实 MCP SDK 与真实 Figma Console MCP 服务完成 stdio 握手及工具发现，获得 121 个工具。
- 实际调用 `figma_get_status`，正确报告服务可运行、Figma 插件尚未连接。

尚未完成的用户环境验证：macOS 本机安装、Figma Desktop Bridge 配对、真实文件读取/写入、OpenAI Secure MCP Tunnel 和当前 ChatGPT 自定义 MCP 工具调用。没有在用户电脑或 Figma 文件里执行安装或写入，不能把上述服务启动测试视为端到端已连接。
