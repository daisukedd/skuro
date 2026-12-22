import type { PaperTone } from '../shared/themes.ts';

/**
 * Estilos do modo Paper, além das cores do tema. O filtro fica no `<html>` porque, só nele, não
 * altera o posicionamento de elementos fixos; assim alcança também imagens, vídeos e iframes.
 */
export function getPaperCSS(tone: PaperTone): string {
  return `
    html { filter: grayscale(1) !important; }
    /* Sem cor, o sublinhado é o que distingue um link do texto. */
    :is(p, li, dd, blockquote, td) a[href]:not(:has(img, svg)) {
      text-decoration: underline !important;
      text-underline-offset: 0.15em;
    }
    ${tone === 'dark' ? 'img, video { filter: brightness(0.8); }' : ''}
  `;
}

let style: HTMLStyleElement | undefined;

/** Aplica o Paper sem o motor, em páginas que já são escuras e mantêm suas próprias cores. */
export function setStandalonePaper(css: string | null): void {
  if (css === null) {
    style?.remove();
    return;
  }
  style ??= document.createElement('style');
  // A classe faz o motor e o detector de páginas escuras ignorarem este estilo.
  style.className = 'darkreader';
  style.media = 'screen';
  if (style.textContent !== css) style.textContent = css;
  if (!style.isConnected) document.documentElement.append(style);
}
