import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const backend = env.VITE_DEV_BACKEND_URL || 'http://127.0.0.1:8000';
  const proxied = ['/api', '/sanctum', '/broadcasting', '/storage', '/sitemap.xml', '/robots.txt'];

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      port: 5173,
      proxy: Object.fromEntries(proxied.map((p) => [p, { target: backend, changeOrigin: false }])),
    },
    build: {
      target: 'es2022',
      sourcemap: false,
      chunkSizeWarningLimit: 900,
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (!id.includes('node_modules')) return undefined;
            if (/[\\/](three|@react-three)[\\/]/.test(id)) return 'three';
            if (/[\\/]gsap[\\/]/.test(id)) return 'gsap';
            if (/[\\/](recharts|d3-[a-z]+|victory-vendor)[\\/]/.test(id)) return 'charts';
            if (/[\\/](laravel-echo|pusher-js)[\\/]/.test(id)) return 'realtime';
            return undefined;
          },
        },
      },
    },
  };
});
