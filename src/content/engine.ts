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

/** Mantém o fundo do tema enquanto folhas de estilo de outra origem são buscadas de novo. */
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

/** Desliga o motor e remove as variáveis que ele deixa no `<html>`, que venceriam as do novo tema. */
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
 * Ativa ou atualiza o tema. Em um tema já ativo, o motor troca na hora apenas as cores que conhece,
 * o que é suficiente durante o arraste de um controle. Cores guardadas em canais, como
 * `rgb(var(--cor))`, e folhas adotadas exigem reiniciá-lo, o que é feito quando a mudança termina.
 */
export function startEngine(theme: EngineTheme, fixes: EngineFixes): void {
  const previous = applied;
  // O motor não sabe atualizar estas opções em um tema já ativo.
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
