import type { FetchRequest, FetchResponse } from '../shared/messages.ts';

// Este módulo deve ser importado antes do motor, que substitui `chrome.runtime.sendMessage`
// por uma versão que descarta a resposta.
const sendMessage = chrome.runtime.sendMessage.bind(chrome.runtime) as (
  message: FetchRequest,
) => Promise<FetchResponse>;

interface EngineWindow {
  DarkReader?: {
    Plugins: { fetch: (request: Pick<FetchRequest, 'url' | 'responseType'>) => Promise<string> };
  };
}

// Ponto de extensão do motor para buscar recursos de outra origem.
(window as unknown as EngineWindow).DarkReader = {
  Plugins: {
    async fetch({ url, responseType }) {
      const response = await sendMessage({ type: 'skuro:fetch', url, responseType });
      if ('error' in response) throw new Error(response.error);
      return response.data;
    },
  },
};
