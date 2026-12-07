import { localConfig, run } from './local-config.mjs';
const { env } = await localConfig();
await run('docker', ['compose', 'stop', 'postgres'], env);
console.log('PostgreSQL stopped; data retained. Stop npm run demo with Ctrl+C if it is still running.');
