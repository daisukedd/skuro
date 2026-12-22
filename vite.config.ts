import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { chromeExtension } from './build/extension.ts';
import pkg from './package.json' with { type: 'json' };

const resolve = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig(({ mode }) => ({
  root: resolve('src'),
  publicDir: resolve('public'),
  base: './',
  resolve: { alias: { '@': resolve('src') } },
  plugins: [react(), tailwindcss(), chromeExtension(pkg.version)],
  build: {
    outDir: resolve('dist'),
    emptyOutDir: true,
    sourcemap: mode === 'development',
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: {
        popup: resolve('src/popup/index.html'),
        background: resolve('src/background/index.ts'),
      },
      output: {
        entryFileNames: (chunk) =>
          chunk.name === 'background' ? 'background.js' : 'assets/[name]-[hash].js',
      },
    },
  },
  test: {
    root: resolve('.'),
    include: ['tests/**/*.test.ts'],
  },
}));
