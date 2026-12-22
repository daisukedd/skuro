import type messages from '../../public/_locales/en/messages.json';

export type MessageKey = keyof typeof messages;

/** Text in the browser's language; Chrome falls back to English when there is no translation. */
export function t(key: MessageKey, ...substitutions: string[]): string {
  return chrome.i18n.getMessage(key, substitutions);
}
