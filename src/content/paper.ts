import type { PaperTone } from '../shared/themes.ts';

/**
 * Paper styles, on top of the theme colors. The filter is set on `<html>` because only there it
 * does not affect fixed positioning; this way it also reaches images, videos and iframes.
 */
export function getPaperCSS(tone: PaperTone): string {
  return `
    html { filter: grayscale(1) !important; }
    /* Without color, the underline is what tells a link from regular text. */
    :is(p, li, dd, blockquote, td) a[href]:not(:has(img, svg)) {
      text-decoration: underline !important;
      text-underline-offset: 0.15em;
    }
    ${tone === 'dark' ? 'img, video { filter: brightness(0.8); }' : ''}
  `;
}

let style: HTMLStyleElement | undefined;

/** Applies Paper without the engine, on pages that are already dark and keep their own colors. */
export function setStandalonePaper(css: string | null): void {
  if (css === null) {
    style?.remove();
    return;
  }
  style ??= document.createElement('style');
  // This class makes the engine and the dark page detector ignore the style.
  style.className = 'darkreader';
  style.media = 'screen';
  if (style.textContent !== css) style.textContent = css;
  if (!style.isConnected) document.documentElement.append(style);
}
