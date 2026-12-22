import type { StatusResponse } from '../shared/messages.ts';
import { shouldDarken, type Settings } from '../shared/settings.ts';
import type { MessageKey } from './i18n.ts';

export interface SiteState {
  /** Posição da chave do site, independente da chave geral. */
  darken: boolean;
  message: MessageKey;
}

/** `status` é `null` quando a extensão não pode rodar na página. */
export function getSiteState(settings: Settings, status: StatusResponse | null): SiteState {
  if (!status) return { darken: false, message: 'siteUnavailable' };

  const { site, pageIsDark } = status;
  const darken = shouldDarken({ ...settings, enabled: true }, site, pageIsDark);
  if (!settings.enabled) return { darken, message: 'globalOff' };
  if (darken) return { darken, message: 'siteActive' };
  const turnedOff = settings.sites[site] === 'off';
  return { darken, message: turnedOff ? 'siteOff' : 'siteAlreadyDark' };
}
