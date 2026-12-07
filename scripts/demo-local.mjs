import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';
import { npmExecutable } from './migration-history.mjs';
import { assertPortFree, localConfig, npmRun, waitForHttp } from './local-config.mjs';

await npmRun('setup');
const { env, apiPort, webPort } = await localConfig();
await assertPortFree(apiPort);
await assertPortFree(webPort);
const children = [];
function start(command, args) {
  const child = spawn(command, args, { env, stdio: 'inherit', detached: process.platform !== 'win32' });
  const closed = new Promise(resolve => {
    child.once('error', () => resolve(1));
    child.once('exit', code => resolve(code ?? 1));
  });
  children.push({ child, closed });
  return closed;
}
function signalChildren(signal) {
  for (const { child } of children) {
    if (child.exitCode !== null || !child.pid) continue;
    try {
      if (process.platform === 'win32') child.kill(signal);
      else process.kill(-child.pid, signal);
    } catch (error) { if (error.code !== 'ESRCH') throw error; }
  }
}
let interrupted = false;
const onSignal = () => { interrupted = true; signalChildren('SIGTERM'); };
process.once('SIGINT', onSignal);
process.once('SIGTERM', onSignal);
try {
  const api = start(process.execPath, ['--watch', '--import', 'tsx', 'apps/api/src/index.ts']);
  const web = start(npmExecutable(), ['run', 'dev', '--workspace', '@borecount/demo-web', '--', '--host', '127.0.0.1', '--port', String(webPort), '--strictPort']);
  const exited = Promise.race([api, web]);
  const ready = Promise.all([
    waitForHttp(`http://127.0.0.1:${apiPort}/ready`, async response => (await response.json()).ok === true),
    waitForHttp(`http://127.0.0.1:${webPort}/console.html`, async response => (await response.text()).includes('<div id="root">')),
  ]);
  await Promise.race([ready, exited.then(() => { throw new Error('A demo process stopped before startup completed. Check the error above.'); })]);
  console.log(`Borecount demo is ready: http://localhost:${webPort}/console.html`);
  console.log('In another terminal: npm run first-transaction && npm run credits-demo');
  console.log('Ctrl+C stops API and web. npm run down also stops PostgreSQL and keeps your data.');
  const code = await exited;
  if (!interrupted) process.exitCode = code || 1;
} finally {
  signalChildren('SIGTERM');
  await Promise.race([Promise.all(children.map(item => item.closed)), delay(5000, undefined, { ref: false })]);
  signalChildren('SIGKILL');
  process.removeListener('SIGINT', onSignal);
  process.removeListener('SIGTERM', onSignal);
}
