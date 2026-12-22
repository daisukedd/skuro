import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import pkg from './package.json' with { type: 'json' };
import { createManifest } from './src/manifest.ts';

const resolve = (path: string) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig(({ mode }) => ({
  root: resolve('src'),
  publicDir: resolve('public'),
  base: './',
  plugins: [
    {
      name: 'chrome-manifest',
      apply: 'build',
      generateBundle() {
        this.emitFile({
          type: 'asset',
          fileName: 'manifest.json',
          source: JSON.stringify(createManifest(pkg.version), null, 2),
        });
      },
    },
  ],
  build: {
    outDir: resolve('dist'),
    emptyOutDir: true,
    sourcemap: mode === 'development',
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: { popup: resolve('src/popup/index.html') },
    },
  },
  test: {
    root: resolve('.'),
    include: ['tests/**/*.test.ts'],
  },
}));
