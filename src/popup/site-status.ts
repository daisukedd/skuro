import type { StatusResponse } from '../shared/messages.ts';
import { getLook, isSiteActive, type Settings } from '../shared/settings.ts';
import type { MessageKey } from './i18n.ts';

export interface SiteState {
  active: boolean;
  /** Ausente enquanto a página não responde. */
  message?: MessageKey;
}

/** `status` é `null` quando a extensão não pode rodar na página, e `undefined` ao carregar. */
export function getSiteState(
  settings: Settings,
  status: StatusResponse | null | undefined,
): SiteState {
  if (status === undefined) return { active: false };
  if (!status) return { active: false, message: 'siteUnavailable' };
  if (!settings.enabled) return { active: false, message: 'globalOff' };

  const { site, pageIsDark } = status;
  if (isSiteActive(settings, site, pageIsDark)) {
    return {
      active: true,
      message: getLook(settings, site).theme === 'paper' ? 'paperActive' : 'siteActive',
    };
  }
  return {
    active: false,
    message: settings.sites[site]?.active === false ? 'siteOff' : 'siteAlreadyDark',
  };
}
