import { expect, it } from 'vitest';
import { getSiteState } from '../src/popup/site-status.ts';
import { withDefaults, type Settings } from '../src/shared/settings.ts';

const site = 'example.com';

it.each<[string, Partial<Settings>, boolean | null, ReturnType<typeof getSiteState>]>([
  ['página bloqueada', {}, null, { active: false, message: 'siteUnavailable' }],
  ['página clara', {}, false, { active: true, message: 'siteActive' }],
  ['página já escura', {}, true, { active: false, message: 'siteAlreadyDark' }],
  [
    'desligada no site',
    { sites: { [site]: { active: false } } },
    false,
    { active: false, message: 'siteOff' },
  ],
  ['desligada no geral', { enabled: false }, false, { active: false, message: 'globalOff' }],
  ['Paper em página já escura', { theme: 'paper' }, true, { active: true, message: 'paperActive' }],
])('%s', (_, settings, pageIsDark, expected) => {
  const status = pageIsDark === null ? null : { site, pageIsDark, seed: null };
  expect(getSiteState(withDefaults(settings), status)).toEqual(expected);
});
