import { PAPERS, THEME_MODES, TONES, type ThemeChoice } from './themes.ts';

/** Tudo o que define a aparência de uma página; é o que um preset guarda. */
export interface Look extends ThemeChoice {
  brightness: number;
  contrast: number;
  sepia: number;
  grayscale: number;
}

export interface SiteRule {
  /** Escolha do usuário de ligar ou desligar; sem ela, vale o automático. */
  active?: boolean;
  /** Preset salvo só para este site. */
  look?: Look;
}

export interface Settings extends Look {
  enabled: boolean;
  /** Mantém intactas as páginas que já são escuras. */
  detectDarkPages: boolean;
  /** Regras por hostname. */
  sites: Record<string, SiteRule>;
}

export const SETTINGS_KEY = 'settings';

export const DEFAULT_LOOK: Readonly<Look> = {
  theme: 'aura',
  tone: 'neutral',
  paperTone: 'dark',
  brightness: 100,
  contrast: 100,
  sepia: 0,
  grayscale: 0,
};

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  ...DEFAULT_LOOK,
  enabled: true,
  detectDarkPages: true,
  sites: {},
};

function parseLook(stored: Partial<Look> | undefined): Look {
  const { theme, tone, paperTone, brightness, contrast, sepia, grayscale } = {
    ...DEFAULT_LOOK,
    ...stored,
  };
  return {
    // Um tema pode deixar de existir entre versões.
    theme: THEME_MODES.includes(theme) ? theme : DEFAULT_LOOK.theme,
    tone: Object.hasOwn(TONES, tone) ? tone : DEFAULT_LOOK.tone,
    paperTone: Object.hasOwn(PAPERS, paperTone) ? paperTone : DEFAULT_LOOK.paperTone,
    brightness,
    contrast,
    sepia,
    grayscale,
  };
}

/** Antes dos presets, a regra de um site era apenas `on` ou `off`. */
function parseRule(stored: SiteRule | 'on' | 'off'): SiteRule {
  if (typeof stored === 'string') return { active: stored === 'on' };
  const rule: SiteRule = {};
  if (stored.active !== undefined) rule.active = stored.active;
  if (stored.look) rule.look = parseLook(stored.look);
  return rule;
}

export function withDefaults(value: unknown): Settings {
  const stored = value as Partial<Settings> | undefined;
  return {
    ...parseLook(stored),
    enabled: stored?.enabled ?? DEFAULT_SETTINGS.enabled,
    detectDarkPages: stored?.detectDarkPages ?? DEFAULT_SETTINGS.detectDarkPages,
    sites: Object.fromEntries(
      Object.entries(stored?.sites ?? {}).map(([site, rule]) => [site, parseRule(rule)]),
    ),
  };
}

export async function loadSettings(): Promise<Settings> {
  const items = await chrome.storage.local.get(SETTINGS_KEY);
  return withDefaults(items[SETTINGS_KEY]);
}

export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}

/** Aparência em uso em um site: o preset dele ou a geral. */
export function getLook(settings: Settings, site: string): Look {
  return settings.sites[site]?.look ?? parseLook(settings);
}

export function shouldDarken(settings: Settings, site: string, pageIsDark: boolean): boolean {
  if (!settings.enabled) return false;
  const rule = settings.sites[site];
  if (rule?.active !== undefined) return rule.active;
  // Um preset salvo é uma escolha explícita, que vale também em páginas já escuras.
  return Boolean(rule?.look) || !(settings.detectDarkPages && pageIsDark);
}

/**
 * Se a extensão altera a página de alguma forma. O Paper também vale para páginas que já são
 * escuras: elas mantêm o próprio tema, mas perdem as cores.
 */
export function isSiteActive(settings: Settings, site: string, pageIsDark: boolean): boolean {
  if (getLook(settings, site).theme === 'paper') {
    return settings.enabled && settings.sites[site]?.active !== false;
  }
  return shouldDarken(settings, site, pageIsDark);
}

function setRule(settings: Settings, site: string, rule: SiteRule): Settings {
  const sites = Object.fromEntries(Object.entries(settings.sites).filter(([key]) => key !== site));
  if (rule.active !== undefined || rule.look) sites[site] = rule;
  return { ...settings, sites };
}

/** Liga ou desliga a extensão em um site, guardando a escolha só se ela diferir do automático. */
export function setSiteActive(
  settings: Settings,
  site: string,
  active: boolean,
  pageIsDark: boolean,
): Settings {
  const { look } = settings.sites[site] ?? {};
  const automatic = setRule(settings, site, look ? { look } : {});
  if (isSiteActive({ ...automatic, enabled: true }, site, pageIsDark) === active) return automatic;
  return setRule(settings, site, look ? { active, look } : { active });
}

/** Altera a aparência: a do preset do site, se houver um, ou a geral. */
export function changeLook(settings: Settings, site: string, changes: Partial<Look>): Settings {
  const rule = settings.sites[site];
  if (!rule?.look) return { ...settings, ...changes };
  return setRule(settings, site, { ...rule, look: { ...rule.look, ...changes } });
}

/** Salva a aparência em uso como preset do site ou, ao desfazer, volta a usar a geral. */
export function setSitePreset(settings: Settings, site: string, saved: boolean): Settings {
  const { active } = settings.sites[site] ?? {};
  const rule: SiteRule = active === undefined ? {} : { active };
  if (saved) rule.look = getLook(settings, site);
  return setRule(settings, site, rule);
}
