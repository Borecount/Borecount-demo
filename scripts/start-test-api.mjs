import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const child = spawn(process.execPath, ['--import', 'tsx', 'src/index.ts'], {
  cwd: fileURLToPath(new URL('../apps/api/', import.meta.url)),
  stdio: 'inherit',
  env: {
    ...process.env,
    DATABASE_URL: process.env.DATABASE_URL_TEST ??
      'postgresql://luxledger:luxledger@127.0.0.1:5433/luxledger_demo_test',
    PORT: '3100',
    NODE_ENV: 'test',
    // The full browser suite provisions more than the public hourly session allowance.
    RATE_LIMIT_SESSION_MAX_REQUESTS: process.env.RATE_LIMIT_SESSION_MAX_REQUESTS ?? '100',
    JWT_SIGNING_KEY: 'MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY',
  },
});

const forward = (signal) => child.kill(signal);
process.once('SIGINT', () => forward('SIGINT'));
process.once('SIGTERM', () => forward('SIGTERM'));
child.once('exit', (code) => { process.exitCode = code ?? 1; });
