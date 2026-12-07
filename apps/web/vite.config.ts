import { defineConfig, loadEnv } from 'vite';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const envDir = fileURLToPath(new URL('../..', import.meta.url));
  const env = loadEnv(mode, envDir, 'VITE_');
  const localEnv = loadEnv(mode, envDir, '');
  const apiTarget = `http://127.0.0.1:${mode === 'test' ? 3100 : process.env.PORT || localEnv.PORT || 3000}`;
  const publicUrl = new URL(env.VITE_PUBLIC_URL || 'https://borecount.dev/');
  if (!['http:', 'https:'].includes(publicUrl.protocol)) {
    throw new Error('VITE_PUBLIC_URL must be an HTTP(S) URL');
  }
  const websiteId = process.env.VITE_UMAMI_WEBSITE_ID || '';
  if (websiteId && !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(websiteId)) {
    throw new Error('VITE_UMAMI_WEBSITE_ID must be a UUID');
  }
  return {
    envDir,
    define: { 'import.meta.env.VITE_PUBLIC_URL': JSON.stringify(publicUrl.href) },
    plugins: [react(), {
      name: 'borecount-analytics-config',
      transformIndexHtml: html => html.replaceAll('__BORECOUNT_UMAMI_WEBSITE_ID__', websiteId),
    }],
    build: {
      rollupOptions: {
        input: {
          main: fileURLToPath(new URL('./index.html', import.meta.url)),
          console: fileURLToPath(new URL('./console.html', import.meta.url)),
          quickstart: fileURLToPath(new URL('./quickstart.html', import.meta.url)),
        },
      },
    },
    server: {
      port: Number(process.env.WEB_PORT || localEnv.WEB_PORT || 5173),
      strictPort: true,
      proxy: {
        '/v1': apiTarget,
        '/demo': apiTarget,
        '/docs': apiTarget,
        '/openapi.yaml': apiTarget,
      },
    },
  };
});
