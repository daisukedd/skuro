import { expect, it } from 'vitest';
import { getSiteState } from '../src/popup/site-status.ts';
import { withDefaults, type Settings } from '../src/shared/settings.ts';

const site = 'example.com';

it.each<[string, Partial<Settings>, boolean | null, ReturnType<typeof getSiteState>]>([
  ['página bloqueada', {}, null, { darken: false, message: 'siteUnavailable' }],
  ['página clara', {}, false, { darken: true, message: 'siteActive' }],
  ['página já escura', {}, true, { darken: false, message: 'siteAlreadyDark' }],
  ['desligada no site', { sites: { [site]: 'off' } }, false, { darken: false, message: 'siteOff' }],
  ['desligada no geral', { enabled: false }, false, { darken: true, message: 'globalOff' }],
])('%s', (_, settings, pageIsDark, expected) => {
  const status = pageIsDark === null ? null : { site, pageIsDark };
  expect(getSiteState(withDefaults(settings), status)).toEqual(expected);
});
