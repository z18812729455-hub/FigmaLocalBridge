import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';

const bundle = path.dirname(fileURLToPath(import.meta.url));
const root = process.env.FIGMA_BRIDGE_INSTALL_DIR || path.join(os.homedir(), '.figma-local-bridge');
const archive = path.join(bundle, 'figma-console-mcp-1.44.2.tgz');
const expected = 'bOos1ea9lbGvC2S3Pnl6rOvSblyIp4DM9bZQn4DzCbGQvZoRuTTc55ZJAoTv4XHqmAbFYcu2kclr7naGbNuYGA==';
const actual = crypto.createHash('sha512').update(fs.readFileSync(archive)).digest('base64');
if (actual !== expected) throw new Error('安装包完整性校验失败，停止安装。');
fs.mkdirSync(root, { recursive: true, mode: 0o700 });
console.log('正在安装固定版本 Figma Console MCP 1.44.2；不会要求 Figma Token。');
const install = spawnSync('npm', ['install', '--prefix', root, '--ignore-scripts', '--omit=dev', '--save-exact', '--no-audit', '--no-fund', archive], { stdio: 'inherit' });
if (install.status !== 0) process.exit(install.status || 1);
for (const name of ['runner.mjs', 'check.mjs', 'check.command', 'connect-chatgpt.command', 'README_zh.md']) {
  fs.copyFileSync(path.join(bundle, name), path.join(root, name));
  fs.chmodSync(path.join(root, name), name.endsWith('.command') ? 0o700 : 0o600);
}
const server = path.join(root, 'node_modules', 'figma-console-mcp', 'dist', 'local.js');
const plugin = spawnSync(process.execPath, [server, '--print-path'], { encoding: 'utf8' });
if (plugin.status !== 0) throw new Error(plugin.stderr || '插件文件准备失败。');
const manifest = plugin.stdout.trim().split('\n').at(-1);
if (!fs.existsSync(manifest)) throw new Error('未找到插件 manifest.json。');
const runner = path.join(root, 'runner.mjs');
const spec = { command: process.execPath, args: [runner] };
const json = JSON.stringify({ mcpServers: { 'figma-local-bridge': spec } }, null, 2) + '\n';
const toml = `[mcp_servers.figma-local-bridge]\ncommand = ${JSON.stringify(process.execPath)}\nargs = [${JSON.stringify(runner)}]\nstartup_timeout_sec = 60\ntool_timeout_sec = 300\nenabled = true\n`;
fs.writeFileSync(path.join(root, 'mcp.config.json'), json, { mode: 0o600 });
fs.writeFileSync(path.join(root, 'codex.config.toml'), toml, { mode: 0o600 });
fs.writeFileSync(path.join(root, 'runtime.json'), JSON.stringify({ node: process.execPath, manifest, version: '1.44.2' }, null, 2), { mode: 0o600 });
fs.writeFileSync(path.join(root, 'node-path'), process.execPath + '\n', { mode: 0o600 });
let client = process.argv.find(a => a.startsWith('--client='))?.split('=')[1];
if (!client) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    console.log('\n选择接入位置：1 Codex 本地客户端；2 Cursor；3 当前 ChatGPT（需要自定义 MCP 隧道）。');
    client = ({ '1': 'codex', '2': 'cursor', '3': 'chatgpt', '': 'chatgpt' })[(await rl.question('输入 1/2/3，默认 3：')).trim()];
  } finally { rl.close(); }
}
const backup = file => {
  if (fs.existsSync(file)) {
    const dest = `${file}.backup-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    fs.copyFileSync(file, dest, fs.constants.COPYFILE_EXCL);
    fs.chmodSync(dest, 0o600);
    console.log(`原配置已备份：${dest}`);
  }
};
if (client === 'cursor') {
  const target = path.join(os.homedir(), '.cursor', 'mcp.json');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const existing = fs.existsSync(target) ? JSON.parse(fs.readFileSync(target, 'utf8')) : {};
  if (!existing || Array.isArray(existing) || typeof existing !== 'object') throw new Error('Cursor 原配置格式异常，未更改。');
  existing.mcpServers ??= {};
  if (Array.isArray(existing.mcpServers) || typeof existing.mcpServers !== 'object') throw new Error('mcpServers 格式异常，未更改。');
  backup(target);
  existing.mcpServers['figma-local-bridge'] = spec;
  fs.writeFileSync(target, JSON.stringify(existing, null, 2) + '\n', { mode: 0o600 });
  console.log(`已配置 Cursor：${target}。请重启 Cursor。`);
} else if (client === 'codex') {
  const target = path.join(os.homedir(), '.codex', 'config.toml');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const existing = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  if (/^\s*\[\s*mcp_servers\.(?:figma-local-bridge|"figma-local-bridge"|'figma-local-bridge')(?:\s*\]|\.)/m.test(existing)) {
    console.log(`已存在同名配置，保留原文件。请对照 ${path.join(root, 'codex.config.toml')} 检查。`);
  } else if (/^\s*mcp_servers\s*=/m.test(existing) || /^\s*\[\s*mcp_servers\s*\]/m.test(existing)) {
    console.log(`原配置采用其他 TOML 写法，未自动修改。请手动合并 ${path.join(root, 'codex.config.toml')}。`);
  } else {
    backup(target);
    fs.writeFileSync(target, existing + '\n' + toml, { mode: 0o600 });
    console.log(`已配置 Codex：${target}。请重启客户端或新建会话。`);
  }
} else if (client !== 'chatgpt' && client !== 'none') {
  throw new Error('客户端选项无效；安装已完成，配置片段已生成。');
}
console.log(`\n本机安装准备完成；Figma 尚未连接。\n\n1. 在 Figma 桌面端打开目标文件。\n2. Plugins → Development → Import plugin from manifest，选择：\n${manifest}\n3. 运行 Figma Desktop Bridge，保持插件窗口打开。\n4. 在另一个终端运行连接检查：\nbash "${path.join(root, 'check.command')}"\n\n当前 ChatGPT 还需运行并保持：\nbash "${path.join(root, 'connect-chatgpt.command')}"\n然后在 ChatGPT 中添加对应 Tunnel 自定义 MCP。详情见 README_zh.md。`);
