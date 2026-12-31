import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const sdk = path.join(root, 'node_modules', '@modelcontextprotocol', 'sdk', 'dist', 'esm', 'client');
const { Client } = await import(pathToFileURL(path.join(sdk, 'index.js')).href);
const { StdioClientTransport } = await import(pathToFileURL(path.join(sdk, 'stdio.js')).href);
const client = new Client({ name: 'figma-local-bridge-check', version: '1.0.0' });
const transport = new StdioClientTransport({ command: process.execPath, args: [path.join(root, 'runner.mjs')], stderr: 'pipe' });
const unpack = result => {
  if (result.structuredContent) return result.structuredContent;
  for (const c of result.content || []) {
    if (c.type !== 'text') continue;
    try { return JSON.parse(c.text); } catch { /* identity prefix is not JSON */ }
    const a = c.text.indexOf('{'), b = c.text.lastIndexOf('}');
    if (a >= 0 && b > a) { try { return JSON.parse(c.text.slice(a, b + 1)); } catch {} }
  }
  throw new Error('服务未返回可识别的状态。');
};
try {
  await client.connect(transport);
  // Consume stderr without copying potentially unrelated diagnostic contents to the report.
  transport.stderr?.on('data', () => {});
  const listing = await client.listTools();
  if (!listing.tools.some(t => t.name === 'figma_get_status') || !listing.tools.some(t => t.name === 'figma_execute')) throw new Error('桥接工具列表不完整。');
  console.log(`MCP 握手成功，发现 ${listing.tools.length} 个工具。请在 Figma 中运行 Desktop Bridge。`);
  const deadline = Date.now() + (process.argv.includes('--once') ? 0 : 120000);
  let status;
  do {
    status = unpack(await client.callTool({ name: 'figma_get_status', arguments: { probe: true } }));
    if (status.transport?.active === 'websocket' && status.setup?.probeResult?.success) break;
    if (Date.now() >= deadline) break;
    console.log('等待 Figma Desktop Bridge 连接……');
    await new Promise(resolve => setTimeout(resolve, 3000));
  } while (Date.now() <= deadline);
  if (status.transport?.active !== 'websocket' || !status.setup?.probeResult?.success) {
    console.log('MCP 服务可运行；Figma 插件尚未连通。此结果不代表配置全部完成。');
    process.exitCode = 2;
  } else {
    const read = unpack(await client.callTool({ name: 'figma_execute', arguments: { code: 'return { fileName: figma.root.name, fileKey: figma.fileKey, page: { id: figma.currentPage.id, name: figma.currentPage.name }, selection: figma.currentPage.selection.map(n => ({ id: n.id, name: n.name, type: n.type })) };', timeout: 10000 } }));
    if (!read.success) throw new Error(read.error || '桥接读取失败。');
    const report = { checkedAt: new Date().toISOString(), transport: 'websocket', probe: status.setup.probeResult, result: read.result, canvasModified: false };
    fs.writeFileSync(path.join(root, 'connection-report.json'), JSON.stringify(report, null, 2), { mode: 0o600 });
    console.log(`桥接读取成功：${read.result.fileName} / ${read.result.page.name}。未修改画布。`);
    console.log('检查结束后，本检查进程会关闭；请由正式 MCP 客户端或隧道保持服务运行。');
  }
} catch (error) {
  console.error(`连接检查失败：${error.message}`);
  process.exitCode = 1;
} finally {
  await client.close().catch(() => {});
}
