import type { FetchRequest, FetchResponse } from '../shared/messages.ts';
import { sendMessage } from './messaging.ts';

const SETTLE_CHECK_INTERVAL = 50;
const SETTLE_TIMEOUT = 1000;

let pending = 0;

/** Waits for ongoing fetches, with a limit in case one of them hangs. */
export async function whenFetchesSettle(): Promise<void> {
  const deadline = Date.now() + SETTLE_TIMEOUT;
  do {
    await new Promise((resolve) => setTimeout(resolve, SETTLE_CHECK_INTERVAL));
  } while (pending > 0 && Date.now() < deadline);
}

interface EngineWindow {
  DarkReader?: {
    Plugins: { fetch: (request: Pick<FetchRequest, 'url' | 'responseType'>) => Promise<string> };
  };
}

// The engine's extension point for fetching cross-origin resources.
(window as unknown as EngineWindow).DarkReader = {
  Plugins: {
    async fetch({ url, responseType }) {
      pending++;
      try {
        const request: FetchRequest = { type: 'skuro:fetch', url, responseType };
        const response = await sendMessage<FetchResponse>(request);
        if ('error' in response) throw new Error(response.error);
        return response.data;
      } finally {
        pending--;
      }
    },
  },
};
