import assert from 'node:assert/strict';
import test from 'node:test';
import { chmod, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { localConfig } from '../../scripts/local-config.mjs';

async function withConfigPath(path, check) {
  const previous = process.env.BORECOUNT_ENV_FILE;
  process.env.BORECOUNT_ENV_FILE = path;
  try { await check(); }
  finally {
    if (previous === undefined) delete process.env.BORECOUNT_ENV_FILE;
    else process.env.BORECOUNT_ENV_FILE = previous;
  }
}

test('a missing local configuration points the developer to setup', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'borecount-config-'));
  try {
    await withConfigPath(join(directory, 'missing'), async () => {
      await assert.rejects(localConfig(), /Local configuration is missing\. Run npm run setup first\./);
    });
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('a directory read failure retains its filesystem error', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'borecount-config-'));
  try {
    await withConfigPath(directory, async () => {
      await assert.rejects(localConfig(), { code: 'EISDIR' });
    });
  } finally { await rm(directory, { recursive: true, force: true }); }
});

test('an unreadable local configuration retains EACCES', {
  skip: process.platform === 'win32' || process.getuid?.() === 0,
}, async () => {
  const directory = await mkdtemp(join(tmpdir(), 'borecount-config-'));
  const path = join(directory, 'unreadable');
  try {
    await writeFile(path, '', { mode: 0o600 });
    await chmod(path, 0o000);
    await withConfigPath(path, async () => {
      await assert.rejects(localConfig(), { code: 'EACCES' });
    });
  } finally {
    await chmod(path, 0o600);
    await rm(directory, { recursive: true, force: true });
  }
});
