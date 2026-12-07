import { readFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { npmExecutable } from './migration-history.mjs';

export const envFile = () => resolve(process.env.BORECOUNT_ENV_FILE || '.env');

export async function localConfig() {
  let contents;
  try { contents = await readFile(envFile(), 'utf8'); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    throw new Error('Local configuration is missing. Run npm run setup first.');
  }
  const env = { ...parseEnv(contents), ...process.env };
  const database = new URL(env.DATABASE_URL);
  if (!['postgres:', 'postgresql:'].includes(database.protocol) ||
      !['localhost', '127.0.0.1', '[::1]'].includes(database.hostname) ||
      database.pathname !== '/luxledger' || env.NODE_ENV !== 'development' || env.PUBLIC_DEMO === 'true') {
    throw new Error('Starter commands require a local development database named luxledger. Use the deployment runbooks for other environments.');
  }
  const port = (value, name) => {
    const number = Number(value);
    if (!Number.isInteger(number) || number < 1 || number > 65535) throw new Error(`${name} must be a port between 1 and 65535`);
    return number;
  };
  const apiPort = port(env.PORT || '3000', 'PORT');
  const webPort = port(env.WEB_PORT || '5173', 'WEB_PORT');
  if (apiPort === webPort) throw new Error('PORT and WEB_PORT must be different');
  env.BORECOUNT_DB_PORT = String(port(database.port || '5432', 'DATABASE_URL port'));
  env.TSX_TSCONFIG_PATH = resolve('apps/api/tsconfig.json');
  return { env, apiPort, webPort };
}

export function run(command, args, env = process.env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { env, stdio: 'inherit' });
    child.once('error', reject);
    child.once('exit', (code, signal) => code === 0 ? resolve() : reject(new Error(`${command} failed (${signal ?? code})`)));
  });
}
export const npmRun = (script, env) => run(npmExecutable(), ['run', script], env);

export async function assertPortFree(port) {
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', () => reject(new Error(`Local port ${port} is already in use; change PORT or WEB_PORT in .env.`)));
    server.listen(port, '127.0.0.1', resolve);
  });
  await new Promise(resolve => server.close(resolve));
}

export async function waitForHttp(url, validate, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1000) });
      if (response.ok && await validate(response)) return;
    } catch { /* The process may still be starting. */ }
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error(`Local service did not become ready: ${url}`);
}
