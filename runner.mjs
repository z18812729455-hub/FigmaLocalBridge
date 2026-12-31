import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

const root = path.dirname(fileURLToPath(import.meta.url));
// Intentionally use Plugin API bridge only. Inherited REST credentials are not forwarded.
const env = { ...process.env, FIGMA_ACCESS_TOKEN: '', FIGMA_WS_HOST: 'localhost', ENABLE_MCP_APPS: 'false', FIGMA_MCP_HTTP_PORT: '', FIGMA_MCP_HTTP_TOKEN: '' };
delete env.CONTROL_PLANE_API_KEY;
delete env.OPENAI_API_KEY;
delete env.OPENAI_ADMIN_KEY;
const child = spawn(process.execPath, [path.join(root, 'node_modules', 'figma-console-mcp', 'dist', 'local.js')], { env, stdio: 'inherit' });
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => child.kill(sig));
child.on('exit', (code, signal) => { process.exitCode = code ?? (signal ? 1 : 0); });
