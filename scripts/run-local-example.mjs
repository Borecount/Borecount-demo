import { localConfig, run } from './local-config.mjs';

const name = process.argv[2];
if (!['first-transaction', 'credits-demo'].includes(name)) throw new Error('Unknown local example');
const { env } = await localConfig();
await run(process.execPath, ['--import', 'tsx', `examples/${name}.ts`], env);
