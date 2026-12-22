import { injectProxy } from 'virtual:darkreader-proxy';

/**
 * Runs in the page's own context to tell the engine about styles created by JavaScript
 * (CSS-in-JS, Shadow DOM). It only changes the page while the theme is on, and the engine undoes
 * everything when it is turned off.
 */
const REPLACED = '__skuro__replaced';

// After an extension update, replaces the previous instance.
document.dispatchEvent(new CustomEvent(REPLACED));

const controller = new AbortController();
document.addEventListener(
  REPLACED,
  () => {
    controller.abort();
  },
  { once: true },
);
document.addEventListener(
  '__skuro__injectProxy',
  () => {
    injectProxy(true, true);
  },
  {
    signal: controller.signal,
  },
);
