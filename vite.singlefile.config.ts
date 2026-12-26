import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import fs from 'fs';
import path from 'path';

const pkg = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'package.json'), 'utf8')) as {
  version?: string;
};
const appVersion = pkg.version || '1.0.0';

const stubPwaVirtualPlugin = {
  name: 'stub-virtual-pwa-register',
  resolveId(id: string) {
    if (id === 'virtual:pwa-register') return '\0virtual:pwa-register-stub';
    return null;
  },
  load(id: string) {
    if (id === '\0virtual:pwa-register-stub') {
      return 'export function registerSW() { return () => Promise.resolve(); }';
    }
    return null;
  },
};

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(appVersion),
  },
  plugins: [
    stubPwaVirtualPlugin,
    react(),
    tailwindcss(),
    viteSingleFile(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  build: {
    copyPublicDir: false,
    target: 'esnext',
    assetsInlineLimit: 100000000,
    chunkSizeWarningLimit: 100000,
    cssCodeSplit: false,
    outDir: 'dist-singlefile',
    emptyOutDir: true,
  },
});
