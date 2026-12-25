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
      rolldownOptions: {
        output: {
          // Heavy libraries get their own chunks, without pulling shared deps (React scheduler etc.) into them,
          // so the site shell never downloads three.js unless a page actually needs it.
          // recharts must not have a group: split from its own dependencies, it starts before them and the dashboard crashes in the built version only.
          codeSplitting: {
            includeDependenciesRecursively: false,
            groups: [
              { name: 'three', test: /node_modules[\\/](three|@react-three)[\\/]/ },
              { name: 'gsap', test: /node_modules[\\/]gsap[\\/]/ },
              { name: 'realtime', test: /node_modules[\\/](laravel-echo|pusher-js)[\\/]/ },
            ],
          },
        },
      },
    },
  };
});
