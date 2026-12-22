import { whenFetchesSettle } from './fetch-bridge.ts';
import { disable, enable, isEnabled } from 'darkreader';

type EngineTheme = Parameters<typeof enable>[0];
type EngineFixes = NonNullable<Parameters<typeof enable>[1]>;

const RESTART_DELAY = 400;

let restartTimer: ReturnType<typeof setTimeout> | undefined;
let applied = { theme: '', structure: '' };

function hasUnreadableSheets(): boolean {
  return [...document.styleSheets].some((sheet) => {
    try {
      return !sheet.cssRules;
    } catch {
      return true;
    }
  });
}

/** Keeps the theme background while cross-origin style sheets are fetched again. */
function coverPage(theme: EngineTheme): void {
  const isLight = theme.mode === 0;
  const background = isLight ? theme.lightSchemeBackgroundColor : theme.darkSchemeBackgroundColor;
  const text = isLight ? theme.lightSchemeTextColor : theme.darkSchemeTextColor;
  const cover = document.createElement('style');
  cover.className = 'darkreader';
  cover.textContent = `html, body, body :not(img, picture, video, canvas, iframe, svg, svg *) {
    background-color: ${background} !important;
    color: ${text} !important;
    transition: none !important;
  }`;
  document.documentElement.append(cover);
  void whenFetchesSettle().then(() => {
    cover.remove();
  });
}

/** Stops the engine and removes the variables it leaves on `<html>`, which would beat new ones. */
function shutDown(): void {
  disable();
  const { style } = document.documentElement;
  for (const property of [...style]) {
    if (property.startsWith('--darkreader-')) style.removeProperty(property);
  }
}

function restart(theme: EngineTheme, fixes: EngineFixes): void {
  const needsCover = hasUnreadableSheets();
  shutDown();
  enable(theme, fixes);
  if (needsCover) coverPage(theme);
}

/**
 * Enables or updates the theme. On an active theme, the engine instantly swaps only the colors it
 * knows, which is enough while a slider is dragged. Colors stored as channels, such as
 * `rgb(var(--color))`, and adopted sheets need a restart, done once the change settles.
 */
export function startEngine(theme: EngineTheme, fixes: EngineFixes): void {
  const previous = applied;
  // The engine cannot update these options on an active theme.
  const next = { theme: JSON.stringify(theme), structure: `${theme.mode} ${fixes.css}` };
  if (isEnabled() && next.theme === previous.theme && next.structure === previous.structure) return;

  clearTimeout(restartTimer);
  applied = next;
  if (!isEnabled()) {
    enable(theme, fixes);
  } else if (next.structure !== previous.structure) {
    restart(theme, fixes);
  } else {
    enable(theme, fixes);
    restartTimer = setTimeout(() => {
      restart(theme, fixes);
    }, RESTART_DELAY);
  }
}

export function stopEngine(): void {
  clearTimeout(restartTimer);
  if (isEnabled()) shutDown();
}
