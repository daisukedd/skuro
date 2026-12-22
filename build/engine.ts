import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const PROXY_ID = 'virtual:darkreader-proxy';
const ENGINE = fileURLToPath(import.meta.resolve('darkreader/darkreader.mjs'));

function matchOnce(source: string, pattern: RegExp): string {
  const [match, ...others] = source.matchAll(new RegExp(pattern, 'gm'));
  if (!match || others.length > 0) {
    throw new Error(`The darkreader package changed; review build/engine.ts (${String(pattern)})`);
  }
  return match[0];
}

const PATCHES: { pattern: RegExp; replacement: string }[] = [
  // The engine injects part of its code in an inline `<script>`, which many sites block with CSP.
  // That function is extracted into our own page script (see below) and triggered by an event.
  {
    pattern: /^ *const proxyScript = createOrUpdateScript\([\s\S]*?^ *proxyScript\.remove\(\);$/,
    replacement: `document.dispatchEvent(new CustomEvent('__skuro__injectProxy'));`,
  },
  // `btoa` throws on characters outside Latin-1, which interrupted the theme on pages that have
  // them inside an SVG.
  {
    pattern: /btoa\(svgString\)/,
    replacement: 'btoa(unescape(encodeURIComponent(svgString)))',
  },
  // SVGs that cannot be analyzed are left as they are, without an unhandled rejection.
  {
    pattern: /(?<=svg\.removeAttribute\("data-darkreader-inline-invert"\);\s*\}\s*\}\));/,
    replacement: '.catch(() => {});',
  },
  // A custom element may be defined after the engine was restarted.
  {
    pattern: /elementsDefinitionCallback\(Array\.from\(elements\)\)/,
    replacement: 'elementsDefinitionCallback(Array.from(elements ?? []))',
  },
  // Without color, only lightness separates text from background. The engine adjusts it before
  // removing the color, leaving reds and blues too dark; at 100% grayscale the order is reversed.
  {
    pattern: /const hsl = rgbToHSL\(rgb\);(?=\s*const pole = poleColor)/,
    replacement: `
    if (theme.grayscale === 100) {
      const gray = Math.round(0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b);
      rgb = {...rgb, r: gray, g: gray, b: gray};
    }
    const hsl = rgbToHSL(rgb);`,
  },
  // On light Paper, darken mid-tone text that would fade into the gray background. Light text is
  // kept, since it is used on dark backgrounds.
  {
    pattern: /(?<=function _modifyForegroundColor\(rgb, theme\) \{\s*if \(theme\.mode === 0\) \{)/,
    replacement: `
      const luma = 0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b;
      if (theme.grayscale === 100 && luma > 60 && luma < 160) {
        rgb = {...rgb, r: 60, g: 60, b: 60};
      }`,
  },
  // On shutdown, the engine forgot to discard the dark versions of adopted style sheets and
  // reused them with the colors of the previous theme.
  {
    pattern: /(?<=cleaners\.splice\(0\);\s*)cancelAsyncOperations = true;(?=\s*clear\(\);)/,
    replacement:
      'cancelAsyncOperations = true; getAdoptedSheets(node).forEach((s) => overridesBySource.delete(s));',
  },
];

/** Adapts the darkreader package, made to be embedded in websites, to run in an extension. */
export function darkreaderEngine(): Plugin {
  return {
    name: 'darkreader-engine',
    resolveId: (id) => (id === PROXY_ID ? `\0${PROXY_ID}` : undefined),
    load(id) {
      if (id !== `\0${PROXY_ID}`) return;
      const source = readFileSync(ENGINE, 'utf8');
      return `export ${matchOnce(source, /^function injectProxy\([\s\S]*?^}$/)}`;
    },
    transform(code, id) {
      if (id !== ENGINE) return;
      for (const { pattern, replacement } of PATCHES) {
        matchOnce(code, pattern);
        code = code.replace(new RegExp(pattern, 'm'), () => replacement);
      }
      return { code, map: null };
    },
  };
}
