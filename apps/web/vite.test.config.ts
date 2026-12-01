import { defineConfig, mergeConfig } from 'vite';
import baseConfig from './vite.config';

export default defineConfig((env) => mergeConfig(baseConfig({ ...env, mode: 'test' }), {
  server: { host: '127.0.0.1', port: 5174 },
}));
