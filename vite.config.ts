import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    base: env.VITE_BASE_PATH || './',
    plugins: [react(), tailwindcss()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/react')) {
              return 'vendor-react';
            }
            if (
              id.includes('node_modules/lucide-react') ||
              id.includes('node_modules/zustand') ||
              id.includes('node_modules/idb-keyval')
            ) {
              return 'vendor-ui';
            }
            if (id.includes('src/core/')) {
              return 'game-core';
            }
          },
        },
      },
    },
  };
});
