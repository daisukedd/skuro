import { isDarkColor, parseColor } from './color.ts';

const GRID = [0.1, 0.3, 0.5, 0.7, 0.9];
const OPAQUE = 0.5;
const MEDIA = 'img, video, canvas, iframe, embed, object, svg';

function parentOf(element: Element): Element | null {
  return element.assignedSlot ?? element.parentElement;
}

/** `null` when there is no solid color, i.e. the element is transparent. */
function backgroundIsDark(element: Element): boolean | null {
  const color = parseColor(getComputedStyle(element).backgroundColor);
  return color.a >= OPAQUE ? isDarkColor(color) : null;
}

/** Color of the canvas behind `<html>`, defined by the page's color-scheme. */
function canvasIsDark(): boolean {
  const scheme = getComputedStyle(document.documentElement).colorScheme;
  if (!scheme.includes('dark')) return false;
  return !scheme.includes('light') || matchMedia('(prefers-color-scheme: dark)').matches;
}

function coversPage(element: Element): boolean {
  const { width, height } = element.getBoundingClientRect();
  return width >= innerWidth * 0.9 && height >= document.documentElement.scrollHeight * 0.9;
}

function measure(): boolean {
  const root = document.documentElement;
  const base =
    ((document.body as HTMLElement | null) ? backgroundIsDark(document.body) : null) ??
    backgroundIsDark(root) ??
    canvasIsDark();

  // A dark section (a banner, for example) does not make a page dark: both the background of the
  // whole page and most of the visible area must be dark.
  let pageBackground = base;
  let dark = 0;
  let light = 0;
  for (const x of GRID) {
    for (const y of GRID) {
      let element = document.elementFromPoint(innerWidth * x, innerHeight * y);
      if (!element || element.closest(MEDIA)) continue;

      let visible: boolean | null = null;
      while (element && element !== document.body && element !== root) {
        const isDark = backgroundIsDark(element);
        visible ??= isDark;
        if (isDark !== null && coversPage(element)) {
          pageBackground = isDark;
          break;
        }
        element = parentOf(element);
      }
      if (visible ?? base) dark++;
      else light++;
    }
  }

  const isDark = pageBackground && dark >= light;
  const inverted = [root, document.body as HTMLElement | null].some(
    (element) => element && getComputedStyle(element).filter.includes('invert('),
  );
  return inverted ? !isDark : isDark;
}

function engineSheets(): CSSStyleSheet[] {
  const owned = [...document.styleSheets].filter(
    ({ ownerNode }) => ownerNode instanceof Element && ownerNode.classList.contains('darkreader'),
  );
  const adopted = document.adoptedStyleSheets.filter((sheet) => {
    const rule = sheet.cssRules[0];
    return rule instanceof CSSStyleRule && rule.selectorText.startsWith('#__darkreader');
  });
  return [...owned, ...adopted].filter((sheet) => !sheet.disabled);
}

/**
 * Checks whether the page is already dark without our theme. The theme is suspended and restored
 * synchronously, so nothing is painted; transitions are disabled so they do not skew the colors.
 */
export function isPageDark(): boolean {
  const noTransitions = document.createElement('style');
  noTransitions.className = 'darkreader';
  noTransitions.textContent = '*, ::before, ::after { transition: none !important; }';

  const sheets = engineSheets();
  document.documentElement.append(noTransitions);
  for (const sheet of sheets) sheet.disabled = true;
  try {
    return measure();
  } finally {
    for (const sheet of sheets) sheet.disabled = false;
    // Forces a style recalculation with the final colors before re-enabling transitions.
    void getComputedStyle(document.documentElement).backgroundColor;
    noTransitions.remove();
  }
}
