import type { StatusRequest, StatusResponse } from '../shared/messages.ts';

/** `null` em páginas onde extensões não rodam, como chrome:// e a Web Store. */
export async function getActiveTabStatus(): Promise<StatusResponse | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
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

/** Atalho em uso, que o usuário pode ter alterado ou removido no Chrome. */
export async function getToggleShortcut(): Promise<string> {
  const commands = await chrome.commands.getAll();
  return commands.find(({ name }) => name === 'toggle')?.shortcut ?? '';
}

export function openShortcutSettings(): void {
  void chrome.tabs.create({ url: 'chrome://extensions/shortcuts' });
}
