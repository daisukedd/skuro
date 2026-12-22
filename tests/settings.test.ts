import { describe, expect, it } from 'vitest';
import {
  changeLook,
  DEFAULT_SETTINGS,
  getLook,
  setSiteActive,
  setSitePreset,
  shouldDarken,
  withDefaults,
} from '../src/shared/settings.ts';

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
    const on = withDefaults({ sites: { [SITE]: { active: true } } });
    expect(shouldDarken(on, SITE, true)).toBe(true);
    expect(shouldDarken({ ...on, enabled: false }, SITE, true)).toBe(false);
    expect(shouldDarken(withDefaults({ sites: { [SITE]: { active: false } } }), SITE, false)).toBe(
      false,
    );
  });
});

describe('setSiteActive', () => {
  it('só guarda a escolha quando ela difere do automático', () => {
    const off = setSiteActive(DEFAULT_SETTINGS, SITE, false, false);
    expect(off.sites).toEqual({ [SITE]: { active: false } });
    expect(setSiteActive(off, SITE, true, false).sites).toEqual({});
    expect(setSiteActive(DEFAULT_SETTINGS, SITE, true, true).sites).toEqual({
      [SITE]: { active: true },
    });
  });

  it('desliga o Paper em um site que já é escuro', () => {
    const paper = withDefaults({ theme: 'paper' });
    expect(setSiteActive(paper, SITE, false, true).sites).toEqual({ [SITE]: { active: false } });
  });
});

describe('preset por site', () => {
  const saved = changeLook(setSitePreset(DEFAULT_SETTINGS, SITE, true), SITE, {
    theme: 'tone',
    tone: 'nord',
  });

  it('muda só o site salvo, e as mudanças gerais não o afetam', () => {
    expect(getLook(saved, SITE)).toMatchObject({ theme: 'tone', tone: 'nord' });
    expect(getLook(saved, 'other.com').theme).toBe('aura');
    const general = changeLook(saved, 'other.com', { theme: 'paper' });
    expect(getLook(general, 'other.com').theme).toBe('paper');
    expect(getLook(general, SITE).theme).toBe('tone');
  });

  it('vale em páginas já escuras e volta ao geral quando desfeito', () => {
    expect(shouldDarken(saved, SITE, true)).toBe(true);
    const undone = setSitePreset(saved, SITE, false);
    expect(undone.sites).toEqual({});
    expect(getLook(undone, SITE).theme).toBe('aura');
  });

  it('é mantido ao desligar e religar o site', () => {
    const off = setSiteActive(saved, SITE, false, false);
    expect(shouldDarken(off, SITE, false)).toBe(false);
    expect(setSiteActive(off, SITE, true, false)).toEqual(saved);
  });
});

it('converte as regras de versões anteriores', () => {
  expect(withDefaults({ sites: { a: 'on', b: 'off' } }).sites).toEqual({
    a: { active: true },
    b: { active: false },
  });
});
