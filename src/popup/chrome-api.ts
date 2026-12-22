import type { StatusRequest, StatusResponse } from '../shared/messages.ts';

export async function getActiveTab(): Promise<chrome.tabs.Tab | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

/** `null` on pages where extensions cannot run, such as chrome:// and the Web Store. */
export async function getStatus(tab: chrome.tabs.Tab | undefined): Promise<StatusResponse | null> {
  if (tab?.id === undefined) return null;
  const request: StatusRequest = { type: 'skuro:status' };
  try {
    const response: StatusResponse | undefined = await chrome.tabs.sendMessage(tab.id, request, {
      frameId: 0,
    });
    return response ?? null;
  } catch {
    return null;
  }
}

/** Shortcut in use, which the user may have changed or removed in Chrome. */
export async function getToggleShortcut(): Promise<string> {
  const commands = await chrome.commands.getAll();
  return commands.find(({ name }) => name === 'toggle')?.shortcut ?? '';
}

export function openShortcutSettings(): void {
  void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
}
