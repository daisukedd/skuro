import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { fileURLToPath } from 'node:url';
import {
  chromium,
  test as base,
  type BrowserContext,
  type Page,
  type Worker,
} from '@playwright/test';
import type { Settings } from '../../src/shared/settings.ts';

const DIST = fileURLToPath(new URL('../../dist', import.meta.url));

interface Resource {
  body: string | Buffer;
  /** Nunca responde, como um anúncio travado. */
  hang?: boolean;
  type?: string;
  csp?: string;
}

async function serve(resources: Record<string, Resource>) {
  const server = createServer((request, response) => {
    const resource = resources[request.url ?? ''];
    if (!resource) {
      response.writeHead(404).end();
      return;
    }
    if (resource.hang) return;
    response.setHeader('Content-Type', resource.type ?? 'text/html; charset=utf-8');
    if (resource.csp) response.setHeader('Content-Security-Policy', resource.csp);
    response.end(resource.body);
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    port,
    close: () => {
      server.closeAllConnections();
      server.close();
    },
  };
}

interface Options {
  /** Idioma da interface do Chrome. */
  uiLanguage: string;
}

interface Fixtures {
  context: BrowserContext;
  worker: Worker;
  extensionUrl: string;
  /** Publica uma página em um servidor local e retorna sua URL. */
  host: (resources: Record<string, Resource>) => Promise<string>;
  configure: (settings: Partial<Settings>) => Promise<void>;
  /** Abre o popup em uma aba, apontado para a página de teste. */
  openPopup: () => Promise<Page>;
}

export const test = base.extend<Options & Fixtures>({
  uiLanguage: ['pt_BR', { option: true }],
  context: async ({ uiLanguage }, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      colorScheme: 'light',
      env: { ...process.env, LANGUAGE: uiLanguage },
      args: [`--disable-extensions-except=${DIST}`, `--load-extension=${DIST}`],
    });
    await use(context);
    await context.close();
  },
  worker: [
    async ({ context }, use) => {
      const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
      // A instalação termina quando as correções por site estão no storage.
      await worker.evaluate(async () => {
        while (!(await chrome.storage.local.get('fixes:*'))['fixes:*']) {
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
      });
      await use(worker);
    },
    { auto: true },
  ],
  extensionUrl: async ({ worker }, use) => {
    await use(new URL('/', worker.url()).href);
  },
  // eslint-disable-next-line no-empty-pattern
  host: async ({}, use) => {
    const servers: { close: () => void }[] = [];
    await use(async (resources) => {
      const server = await serve(resources);
      servers.push(server);
      return `http://127.0.0.1:${server.port}`;
    });
    for (const server of servers) server.close();
  },
  configure: async ({ worker }, use) => {
    await use((settings) =>
      worker.evaluate((value) => chrome.storage.local.set({ settings: value }), settings),
    );
  },
  openPopup: async ({ context, extensionUrl }, use) => {
    await use(async () => {
      const popup = await context.newPage();
      await popup.addInitScript(() => {
        const query = chrome.tabs.query.bind(chrome.tabs);
        chrome.tabs.query = (async () => query({ url: 'http://*/*' })) as typeof query;
      });
      await popup.goto(`${extensionUrl}popup/index.html`);
      return popup;
    });
  },
});

export { expect } from '@playwright/test';
