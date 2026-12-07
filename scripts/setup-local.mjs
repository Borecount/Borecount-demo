import { randomBytes } from 'node:crypto';
import { chmod, readFile, writeFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';
import { envFile, localConfig, npmRun, run } from './local-config.mjs';

const path = envFile();
let contents;
try { contents = await readFile(path, 'utf8'); }
catch (error) {
  if (error.code !== 'ENOENT') throw error;
  contents = await readFile('.env.example', 'utf8');
  contents = contents.replace('REPLACE_WITH_BASE64URL_32_BYTE_SECRET', randomBytes(32).toString('base64url'));
  await writeFile(path, contents, { flag: 'wx', mode: 0o600 });
  console.log('Created local configuration with a private JWT secret.');
}
if (parseEnv(contents).JWT_SIGNING_KEY === 'REPLACE_WITH_BASE64URL_32_BYTE_SECRET') {
  contents = contents.replace(/^JWT_SIGNING_KEY=.*$/m, `JWT_SIGNING_KEY=${randomBytes(32).toString('base64url')}`);
  // Restrict an existing file before writing the generated secret into it.
  await chmod(path, 0o600);
  await writeFile(path, contents);
  console.log('Replaced the example JWT placeholder.');
}
const { env } = await localConfig();
if (!/^[A-Za-z0-9_-]{43,}$/.test(env.JWT_SIGNING_KEY || '')) {
  throw new Error('JWT_SIGNING_KEY must contain at least 32 random bytes encoded as base64url; existing values were preserved.');
}
console.log('Starting PostgreSQL and waiting for database readiness…');
await run('docker', ['compose', 'up', '-d', '--wait', '--wait-timeout', '60', 'postgres'], env);
await npmRun('db:migrate:local', env);
console.log('Setup complete. Run npm run demo, then npm run first-transaction or npm run credits-demo in another terminal.');
