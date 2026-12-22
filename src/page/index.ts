import { injectProxy } from 'virtual:darkreader-proxy';

/**
 * Roda no contexto da própria página para avisar o motor sobre estilos criados por JavaScript
 * (CSS-in-JS, Shadow DOM). Só altera a página quando o tema é ativado, e o motor desfaz tudo ao
 * ser desativado.
 */
const REPLACED = '__skuro__replaced';

// Após uma atualização da extensão, substitui a instância anterior.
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
