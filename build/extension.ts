import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build, type Plugin, type Rolldown } from 'vite';
import { createManifest } from '../src/manifest.ts';
import { indexEntries, parseDarkSites, parseFixes } from '../src/shared/site-fixes.ts';
import { darkreaderEngine } from './engine.ts';

const resolve = (path: string) => fileURLToPath(new URL(`../${path}`, import.meta.url));

const CONTENT_SCRIPTS = { page: 'src/page/index.ts', content: 'src/content/index.ts' };
const FIXES = 'vendor/darkreader/dynamic-theme-fixes.config';
const DARK_SITES = 'vendor/darkreader/dark-sites.config';
const LICENSES = {
  'LICENSE.txt': 'LICENSE',
  'LICENSE-darkreader.txt': 'vendor/darkreader/LICENSE',
  'LICENSE-geist.txt': 'node_modules/@fontsource-variable/geist/LICENSE',
};

/** Content scripts cannot be ES modules, so each one is bundled into its own IIFE file. */
async function bundleScript(entry: string, development: boolean) {
  const result = (await build({
    configFile: false,
    logLevel: 'warn',
    publicDir: false,
    plugins: [darkreaderEngine()],
    build: {
      write: false,
      sourcemap: development ? 'inline' : false,
      minify: !development,
      rollupOptions: { input: resolve(entry), output: { format: 'iife' } },
    },
  })) as Rolldown.RolldownOutput;
  return result.output[0];
}

export function chromeExtension(version: string): Plugin {
  let development = false;
  return {
    name: 'chrome-extension',
    apply: 'build',
    configResolved({ mode }) {
      development = mode === 'development';
    },
    async buildStart() {
      for (const [name, entry] of Object.entries(CONTENT_SCRIPTS)) {
        const { code, moduleIds } = await bundleScript(entry, development);
        this.emitFile({ type: 'asset', fileName: `${name}.js`, source: code });
        for (const id of moduleIds) if (!id.startsWith('\0')) this.addWatchFile(id);
      }

      const read = (path: string) => readFileSync(resolve(path), 'utf8');
      const entries = [...parseFixes(read(FIXES)), ...parseDarkSites(read(DARK_SITES))];
      const assets = {
        'manifest.json': JSON.stringify(createManifest(version), null, 2),
        'site-fixes.json': JSON.stringify(indexEntries(entries)),
        ...Object.fromEntries(
          Object.entries(LICENSES).map(([fileName, path]) => [fileName, read(path)]),
        ),
      };
      for (const [fileName, source] of Object.entries(assets)) {
        this.emitFile({ type: 'asset', fileName, source });
      }
    },
  };
}
