import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const PROXY_ID = 'virtual:darkreader-proxy';
const ENGINE = fileURLToPath(import.meta.resolve('darkreader/darkreader.mjs'));

function matchOnce(source: string, pattern: RegExp): string {
  const [match, ...others] = source.matchAll(new RegExp(pattern, 'gm'));
  if (!match || others.length > 0) {
    throw new Error(`O pacote darkreader mudou; revise build/engine.ts (${String(pattern)})`);
  }
  return match[0];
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
  // Um elemento personalizado pode ser definido depois de o motor ter sido reiniciado.
  {
    pattern: /elementsDefinitionCallback\(Array\.from\(elements\)\)/,
    replacement: 'elementsDefinitionCallback(Array.from(elements ?? []))',
  },
  // Sem cor, só a luminosidade distingue o texto do fundo. O motor a ajusta antes de remover a cor,
  // o que deixava textos vermelhos e azuis escuros demais; com 100% de cinza, a ordem é invertida.
  {
    pattern: /const hsl = rgbToHSL\(rgb\);(?=\s*const pole = poleColor)/,
    replacement: `
    if (theme.grayscale === 100) {
      const gray = Math.round(0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b);
      rgb = {...rgb, r: gray, g: gray, b: gray};
    }
    const hsl = rgbToHSL(rgb);`,
  },
  // No Paper claro, escurece textos de tom médio, que sumiriam no fundo cinza. Textos claros ficam
  // como estão, pois são usados sobre fundos escuros.
  {
    pattern: /(?<=function _modifyForegroundColor\(rgb, theme\) \{\s*if \(theme\.mode === 0\) \{)/,
    replacement: `
      const luma = 0.2126 * rgb.r + 0.7152 * rgb.g + 0.0722 * rgb.b;
      if (theme.grayscale === 100 && luma > 60 && luma < 160) {
        rgb = {...rgb, r: 60, g: 60, b: 60};
      }`,
  },
  // Ao ser encerrado, o motor esquecia de descartar as versões escuras das folhas adotadas e as
  // reutilizava com as cores do tema anterior.
  {
    pattern: /(?<=cleaners\.splice\(0\);\s*)cancelAsyncOperations = true;(?=\s*clear\(\);)/,
    replacement:
      'cancelAsyncOperations = true; getAdoptedSheets(node).forEach((s) => overridesBySource.delete(s));',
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
