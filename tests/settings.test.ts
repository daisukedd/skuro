import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, setSite, shouldDarken, withDefaults } from '../src/shared/settings.ts';

const SITE = 'example.com';

describe('shouldDarken', () => {
  it('escurece páginas claras e preserva as que já são escuras', () => {
    expect(shouldDarken(DEFAULT_SETTINGS, SITE, false)).toBe(true);
    expect(shouldDarken(DEFAULT_SETTINGS, SITE, true)).toBe(false);
  });

  it('escurece tudo quando a detecção está desligada', () => {
    expect(shouldDarken({ ...DEFAULT_SETTINGS, detectDarkPages: false }, SITE, true)).toBe(true);
  });

  it('a escolha por site vale mais que a detecção, e a chave geral mais que ambas', () => {
    const on = withDefaults({ sites: { [SITE]: 'on' } });
    expect(shouldDarken(on, SITE, true)).toBe(true);
    expect(shouldDarken({ ...on, enabled: false }, SITE, true)).toBe(false);
    expect(shouldDarken(withDefaults({ sites: { [SITE]: 'off' } }), SITE, false)).toBe(false);
  });
});

describe('setSite', () => {
  it('só guarda a escolha quando ela difere do automático', () => {
    const off = setSite(DEFAULT_SETTINGS, SITE, false, false);
    expect(off.sites).toEqual({ [SITE]: 'off' });
    expect(setSite(off, SITE, true, false).sites).toEqual({});
    expect(setSite(DEFAULT_SETTINGS, SITE, true, true).sites).toEqual({ [SITE]: 'on' });
  });
});
