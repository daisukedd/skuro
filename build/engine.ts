import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const PROXY_ID = 'virtual:darkreader-proxy';
const ENGINE = fileURLToPath(import.meta.resolve('darkreader/darkreader.mjs'));

function matchOnce(source: string, pattern: RegExp): string {
  const matches = source.match(new RegExp(pattern, 'gm')) ?? [];
  if (matches.length !== 1 || !matches[0]) {
    throw new Error(`O pacote darkreader mudou; revise build/engine.ts (${String(pattern)})`);
  }
  return matches[0];
}

const PATCHES: { pattern: RegExp; replacement: string }[] = [
  // O motor injeta parte do código em um `<script>` inline, que a CSP de muitos sites bloqueia.
  // Essa função é extraída para o nosso script de página (abaixo) e acionada por um evento.
  {
    pattern: /^ *const proxyScript = createOrUpdateScript\([\s\S]*?^ *proxyScript\.remove\(\);$/,
    replacement: `document.dispatchEvent(new CustomEvent('__skuro__injectProxy'));`,
  },
  // `btoa` lança exceção com caracteres fora do Latin-1, o que interrompia o tema em páginas com
  // esses caracteres em um SVG.
  {
    pattern: /btoa\(svgString\)/,
    replacement: 'btoa(unescape(encodeURIComponent(svgString)))',
  },
  // SVGs que não podem ser analisados ficam como estão, sem gerar um erro não tratado.
  {
    pattern: /(?<=svg\.removeAttribute\("data-darkreader-inline-invert"\);\s*\}\s*\}\));/,
    replacement: '.catch(() => {});',
  },
];

/** Adapta o pacote darkreader, feito para ser embutido em sites, ao uso em uma extensão. */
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
