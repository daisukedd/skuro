import './fetch-bridge.ts';
import { disable, enable, isEnabled } from 'darkreader';
import type { StatusRequest, StatusResponse } from '../shared/messages.ts';
import { PRESETS } from '../shared/presets.ts';
import { SETTINGS_KEY, shouldDarken, withDefaults, type Settings } from '../shared/settings.ts';
import { fixesKeysFor, resolveFixes, type PageFixes } from '../shared/site-fixes.ts';
import { isPageDark } from './dark-page.ts';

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

function applyTheme(): void {
  if (shouldDarken(settings, site, pageIsDark)) {
    const { brightness, contrast, sepia, grayscale } = settings;
    const colors = PRESETS[settings.preset];
    enable(
      {
        brightness,
        contrast,
        sepia,
        grayscale,
        darkSchemeBackgroundColor: colors.background,
        darkSchemeTextColor: colors.text,
      },
      {
        ...pageFixes.fixes,
        disableStyleSheetsProxy: false,
      },
    );
  } else if (isEnabled()) {
    disable();
  }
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
      if (message.type === 'skuro:status') sendResponse({ site, pageIsDark });
    },
  );
}

// Fora de documentos HTML (XML, SVG, PDF) não há tema a aplicar.
if (
  document.documentElement instanceof HTMLHtmlElement &&
  document.contentType !== 'application/pdf'
) {
  void main();
}
