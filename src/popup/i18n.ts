import type messages from '../../public/_locales/en/messages.json';

export type MessageKey = keyof typeof messages;

/** Texto no idioma do navegador; o Chrome recorre ao inglês se não houver tradução. */
export function t(key: MessageKey, ...substitutions: string[]): string {
  return chrome.i18n.getMessage(key, substitutions);
}
