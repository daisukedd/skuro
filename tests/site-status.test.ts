import { expect, it } from 'vitest';
import { getSiteState } from '../src/popup/site-status.ts';
import { withDefaults, type Settings } from '../src/shared/settings.ts';

const site = 'example.com';

it.each<[string, Partial<Settings>, boolean | null, ReturnType<typeof getSiteState>]>([
  ['blocked page', {}, null, { active: false, message: 'siteUnavailable' }],
  ['light page', {}, false, { active: true, message: 'siteActive' }],
  ['dark page', {}, true, { active: false, message: 'siteAlreadyDark' }],
  [
    'off for the site',
    { sites: { [site]: { active: false } } },
    false,
    { active: false, message: 'siteOff' },
  ],
  ['off everywhere', { enabled: false }, false, { active: false, message: 'globalOff' }],
  ['Paper on a dark page', { theme: 'paper' }, true, { active: true, message: 'paperActive' }],
])('%s', (_, settings, pageIsDark, expected) => {
  const status = pageIsDark === null ? null : { site, pageIsDark, seed: null };
  expect(getSiteState(withDefaults(settings), status)).toEqual(expected);
});
