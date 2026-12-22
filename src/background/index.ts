import type { FetchRequest, FetchResponse } from '../shared/messages.ts';
import { loadSettings, saveSettings } from '../shared/settings.ts';
import { isFixesKey, toStorage, type SiteIndex } from '../shared/site-fixes.ts';
import { fetchResource } from './fetch-resource.ts';

async function installFixes(): Promise<void> {
  const response = await fetch(chrome.runtime.getURL('site-fixes.json'));
  const items = toStorage((await response.json()) as SiteIndex);
  await chrome.storage.local.set(items);

  const stored = Object.keys(await chrome.storage.local.get(null));
  await chrome.storage.local.remove(stored.filter((key) => isFixesKey(key) && !(key in items)));
}

/** Aplica o tema às abas já abertas, sem exigir que o usuário as recarregue. */
async function injectIntoOpenTabs(): Promise<void> {
  // Os tipos do Chrome ainda não incluem `world`.
  const scripts = (chrome.runtime.getManifest().content_scripts ?? []) as {
    js?: string[];
    world?: 'MAIN' | 'ISOLATED';
  }[];
  const tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'], discarded: false });
  await Promise.allSettled(
    tabs.map(async ({ id }) => {
      if (id === undefined) return;
      for (const { js = [], world } of scripts) {
        await chrome.scripting.executeScript({
          target: { tabId: id, allFrames: true },
          files: js,
          world: world ?? 'ISOLATED',
          injectImmediately: true,
        });
      }
    }),
  );
}

chrome.runtime.onInstalled.addListener(({ reason }) => {
  if (reason !== 'install' && reason !== 'update') return;
  void installFixes()
    .catch((error: unknown) => {
      console.error('Falha ao instalar as correções por site', error);
    })
    .then(injectIntoOpenTabs);
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== 'toggle') return;
  void loadSettings().then((settings) => saveSettings({ ...settings, enabled: !settings.enabled }));
});

chrome.runtime.onMessage.addListener(
  (message: FetchRequest, sender, sendResponse: (response: FetchResponse) => void) => {
    if (message.type !== 'skuro:fetch') return false;
    fetchResource(message, sender.origin ?? '').then(
      (data) => {
        sendResponse({ data });
      },
      (error: unknown) => {
        sendResponse({ error: String(error) });
      },
    );
    return true;
  },
);
