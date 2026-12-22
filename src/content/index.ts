import { startEngine, stopEngine } from './engine.ts';
import type { StatusRequest, StatusResponse } from '../shared/messages.ts';
import {
  getLook,
  isSiteActive,
  SETTINGS_KEY,
  shouldDarken,
  withDefaults,
  type Settings,
} from '../shared/settings.ts';
import { fixesKeysFor, resolveFixes, type PageFixes } from '../shared/site-fixes.ts';
import { getThemeColors } from '../shared/themes.ts';
import type { Seed } from '../shared/aura.ts';
import { isPageDark } from './dark-page.ts';
import { getPaperCSS, setStandalonePaper } from './paper.ts';
import { watchSiteColor } from './site-color.ts';

const RECHECK_DELAY = 300;

/** Hostname da aba; os iframes seguem a escolha feita para a página principal. */
function getSite(): string {
  const top = location.ancestorOrigins[location.ancestorOrigins.length - 1];
  return top && URL.canParse(top) ? new URL(top).hostname : location.hostname;
}

const site = getSite();
let settings: Settings;
let pageFixes: PageFixes;
let pageIsDark = false;
let seed: Seed | null = null;

function applyTheme(): void {
  const look = getLook(settings, site);
  const { theme, paperTone, brightness, contrast } = look;
  const isPaper = theme === 'paper';
  const paperCSS = isPaper ? getPaperCSS(paperTone) : '';

  if (!shouldDarken(settings, site, pageIsDark)) {
    stopEngine();
    setStandalonePaper(isPaper && isSiteActive(settings, site, pageIsDark) ? paperCSS : null);
    return;
  }

  setStandalonePaper(null);
  const { background, text } = getThemeColors(look, seed);
  startEngine(
    {
      mode: isPaper && paperTone === 'light' ? 0 : 1,
      brightness,
      contrast,
      // No Paper, a página já fica sem cor.
      sepia: isPaper ? 0 : look.sepia,
      grayscale: isPaper ? 100 : look.grayscale,
      darkSchemeBackgroundColor: background,
      darkSchemeTextColor: text,
      lightSchemeBackgroundColor: background,
      lightSchemeTextColor: text,
    },
    {
      ...pageFixes.fixes,
      css: `${pageFixes.fixes.css}\n${paperCSS}`,
      disableStyleSheetsProxy: false,
    },
  );
}

function checkPage(): void {
  if (!settings.enabled || innerWidth === 0 || innerHeight === 0) return;
  const result = pageFixes.isDarkSite || isPageDark();
  if (result === pageIsDark) return;
  pageIsDark = result;
  applyTheme();
}

let recheckTimer: ReturnType<typeof setTimeout> | undefined;
function scheduleCheck(): void {
  clearTimeout(recheckTimer);
  recheckTimer = setTimeout(checkPage, RECHECK_DELAY);
}

function watchPage(): void {
  const start = () => {
    checkPage();
    // Muitos sites têm um botão de tema próprio, que altera estes atributos.
    const observer = new MutationObserver(scheduleCheck);
    const attributeFilter = ['class', 'theme', 'data-theme', 'data-mode', 'data-color-mode'];
    attributeFilter.push('data-bs-theme', 'data-color-scheme');
    for (const element of [document.documentElement, document.body as HTMLElement | null]) {
      if (element) observer.observe(element, { attributeFilter });
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
  if (document.readyState !== 'complete') {
    window.addEventListener('load', () => {
      checkPage();
      scheduleCheck();
    });
  }
  document.addEventListener('visibilitychange', scheduleCheck);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', scheduleCheck);
}

async function main(): Promise<void> {
  const url = location.href;
  const stored = await chrome.storage.local.get([SETTINGS_KEY, ...fixesKeysFor(url)]);
  settings = withDefaults(stored[SETTINGS_KEY]);
  pageFixes = resolveFixes(url, stored);
  pageIsDark = pageFixes.isDarkSite;

  seed = watchSiteColor((detected) => {
    seed = detected;
    if (getLook(settings, site).theme === 'aura') applyTheme();
  });

  applyTheme();
  watchPage();

  chrome.storage.local.onChanged.addListener((changes) => {
    const change = changes[SETTINGS_KEY];
    if (!change) return;
    settings = withDefaults(change.newValue);
    applyTheme();
    checkPage();
  });

  chrome.runtime.onMessage.addListener(
    (message: StatusRequest, _sender, sendResponse: (response: StatusResponse) => void) => {
      if (message.type === 'skuro:status') sendResponse({ site, pageIsDark, seed });
    },
  );
}

/**
 * Abas que carregam durante a instalação podem receber o script duas vezes, e dois motores na mesma
 * página desligam um ao outro. Após uma atualização, a instância antiga perde o acesso à extensão e
 * pode ser substituída.
 */
function claimPage(): boolean {
  const { runtime } = chrome;
  const scope = window as { skuroIsAlive?: () => boolean };
  if (scope.skuroIsAlive?.()) return false;
  scope.skuroIsAlive = () => (runtime.id as string | undefined) !== undefined;
  return true;
}

// Fora de documentos HTML (XML, SVG, PDF) não há tema a aplicar.
if (
  document.documentElement instanceof HTMLHtmlElement &&
  document.contentType !== 'application/pdf' &&
  claimPage()
) {
  void main();
}
