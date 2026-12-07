// Runs the documented commands against a new Compose project, env file and volume.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chmod, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { randomBytes } from 'node:crypto';
import { npmExecutable } from '../../scripts/migration-history.mjs';
import { waitForHttp } from '../../scripts/local-config.mjs';

const directory = await mkdtemp(join(tmpdir(), 'borecount-quickstart-'));
async function unusedPort() {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}
const [dbPort, apiPort, webPort] = await Promise.all([unusedPort(), unusedPort(), unusedPort()]);
const env = { ...process.env,
  BORECOUNT_ENV_FILE: join(directory, 'starter.env'),
  COMPOSE_PROJECT_NAME: `bc-start-${randomBytes(6).toString('hex')}`,
  DATABASE_URL: `postgresql://luxledger:luxledger@127.0.0.1:${dbPort}/luxledger`,
  BORECOUNT_DB_PORT: String(dbPort), PORT: String(apiPort), WEB_PORT: String(webPort),
  NODE_ENV: 'development', PUBLIC_DEMO: 'false',
};
delete env.JWT_SIGNING_KEY; // Exercise secret generation rather than inheriting a developer secret.
let application;
let applicationDone;
let appOutput = '';
function command(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { env, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', chunk => { output += chunk; });
    child.stderr.on('data', chunk => { output += chunk; });
    child.once('error', reject);
    child.once('exit', code => code === 0 ? resolve(output) : reject(new Error(output)));
  });
}
const npm = script => command(npmExecutable(), ['run', script]);
try {
  await npm('setup');
  let original = await readFile(env.BORECOUNT_ENV_FILE, 'utf8');
  assert.ok(!original.includes('REPLACE_WITH_BASE64URL_32_BYTE_SECRET'));
  assert.equal((await stat(env.BORECOUNT_ENV_FILE)).mode & 0o777, 0o600);
  // An existing copy of the example may be world-readable before secret generation.
  await writeFile(env.BORECOUNT_ENV_FILE, original.replace(/^JWT_SIGNING_KEY=.*$/m, 'JWT_SIGNING_KEY=REPLACE_WITH_BASE64URL_32_BYTE_SECRET'));
  await chmod(env.BORECOUNT_ENV_FILE, 0o644);
  await npm('setup');
  assert.equal((await stat(env.BORECOUNT_ENV_FILE)).mode & 0o777, 0o600, 'Replacing a placeholder makes the existing file private');
  original = await readFile(env.BORECOUNT_ENV_FILE, 'utf8');
  assert.ok(!original.includes('REPLACE_WITH_BASE64URL_32_BYTE_SECRET'));
  await npm('setup');
  assert.equal(await readFile(env.BORECOUNT_ENV_FILE, 'utf8'), original, 'Repeated setup preserves configuration and credentials');
  for (let attempt = 0; attempt < 2; attempt++) {
    assert.match(await npm('first-transaction'), /Retry: no duplicate/);
    assert.match(await npm('credits-demo'), /88 credits available/);
  }
  const occupied = createServer();
  await new Promise(resolve => occupied.listen(apiPort, '127.0.0.1', resolve));
  try { await assert.rejects(npm('demo'), /already in use/); }
  finally { await new Promise(resolve => occupied.close(resolve)); }
  application = spawn(process.execPath, ['scripts/demo-local.mjs'], { env, stdio: ['ignore', 'pipe', 'pipe'] });
  application.stdout.on('data', chunk => { appOutput += chunk; });
  application.stderr.on('data', chunk => { appOutput += chunk; });
  applicationDone = new Promise((resolve, reject) => {
    application.once('error', reject);
    application.once('exit', code => resolve(code));
  });
  await Promise.race([
    Promise.all([
      waitForHttp(`http://127.0.0.1:${apiPort}/ready`, async r => (await r.json()).ok === true, 60_000),
      waitForHttp(`http://127.0.0.1:${webPort}/console.html`, async r => (await r.text()).includes('<div id="root">'), 60_000),
    ]),
    applicationDone.then(() => { throw new Error(`Demo exited during startup: ${appOutput}`); }),
  ]);
  const page = await fetch(`http://127.0.0.1:${webPort}/`);
  const html = await page.text();
  assert.ok(!html.includes('data-copy-install'));
  assert.ok(!html.includes('npm install'));
  assert.ok(html.includes('href="/quickstart.html"'));
  const guide = await (await fetch(`http://127.0.0.1:${webPort}/quickstart.html`)).text();
  assert.ok(guide.includes('npm run credits-demo'));
  // Verify the frontend proxy respects the configured API port, including provisioning.
  const origin = `http://127.0.0.1:${webPort}`;
  const session = await fetch(`${origin}/demo/session`, { method: 'POST', headers: { origin, 'sec-fetch-site': 'same-origin' } });
  assert.equal(session.status, 201);
  application.kill('SIGTERM');
  assert.equal(await applicationDone, 0);
  // Neither child may survive shutdown and steal the next run's port.
  for (const port of [apiPort, webPort]) {
    const probe = createServer();
    await new Promise((resolve, reject) => { probe.once('error', reject); probe.listen(port, '127.0.0.1', resolve); });
    await new Promise(resolve => probe.close(resolve));
  }
  await npm('down');
  await npm('setup');
  assert.equal(await readFile(env.BORECOUNT_ENV_FILE, 'utf8'), original);
  assert.match(await npm('first-transaction'), /Retry: no duplicate/);
  console.log('Quick Start passed: fresh setup, repeated examples, API/web/proxy, graceful stop and restart.');
} finally {
  if (application && application.exitCode === null) { application.kill('SIGTERM'); await applicationDone; }
  await command('docker', ['compose', 'down', '-v']); // Only this test's unique, disposable Compose project.
  await rm(directory, { recursive: true, force: true });
}
