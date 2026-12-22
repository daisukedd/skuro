import type { Seed } from '../shared/aura.ts';
import type { FetchResponse, Request, StatusRequest, StatusResponse } from '../shared/messages.ts';
import { loadSettings, saveSettings } from '../shared/settings.ts';
import { isFixesKey, toStorage, type SiteIndex } from '../shared/site-fixes.ts';
import { fetchResource } from './fetch-resource.ts';
import { getCachedIconSeed, getDeclaredIconSeed } from './site-color.ts';

async function installFixes(): Promise<void> {
  const response = await fetch(chrome.runtime.getURL('site-fixes.json'));
  const items = toStorage((await response.json()) as SiteIndex);
  await chrome.storage.local.set(items);

  const stored = Object.keys(await chrome.storage.local.get(null));
  await chrome.storage.local.remove(stored.filter((key) => isFixesKey(key) && !(key in items)));
}

/** Applies the theme to tabs that are already open, so users do not have to reload them. */
async function injectIntoOpenTabs(): Promise<void> {
  // Chrome's types do not include `world` yet.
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
      console.error('Failed to install the site fixes', error);
    })
    .then(injectIntoOpenTabs);
});

chrome.commands.onCommand.addListener((command) => {
  if (command !== 'toggle') return;
  void loadSettings().then((settings) => saveSettings({ ...settings, enabled: !settings.enabled }));
});

async function getTabSeed(tabId: number): Promise<Seed | null> {
  const request: StatusRequest = { type: 'skuro:status' };
  const status: StatusResponse = await chrome.tabs.sendMessage(tabId, request, { frameId: 0 });
  return status.seed;
}

async function handle(request: Request, sender: chrome.runtime.MessageSender): Promise<unknown> {
  switch (request.type) {
    case 'skuro:fetch':
      try {
        return { data: await fetchResource(request, sender.origin ?? '') } satisfies FetchResponse;
      } catch (error) {
        return { error: String(error) } satisfies FetchResponse;
      }
    case 'skuro:find-icon-seed':
      if (request.iconUrl) {
        return getDeclaredIconSeed(request.iconUrl, sender.origin ?? '').catch(() => null);
      }
      return sender.tab?.url ? getCachedIconSeed(sender.tab.url).catch(() => null) : null;
    case 'skuro:seed':
      // Only fails if the tab was closed in the meantime.
      return sender.tab?.id === undefined
        ? null
        : chrome.tabs.sendMessage(sender.tab.id, request).catch(() => null);
    case 'skuro:get-seed':
      return sender.tab?.id === undefined ? null : getTabSeed(sender.tab.id).catch(() => null);
  }
}

chrome.runtime.onMessage.addListener((request: Request, sender, sendResponse) => {
  void handle(request, sender).then(sendResponse);
  return true;
});
