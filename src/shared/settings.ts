import { isPresetId, type PresetId } from './presets.ts';

export type SiteOverride = 'on' | 'off';

export interface Settings {
  enabled: boolean;
  /** Mantém intactas as páginas que já são escuras. */
  detectDarkPages: boolean;
  preset: PresetId;
  brightness: number;
  contrast: number;
  sepia: number;
  grayscale: number;
  /** Escolhas do usuário por hostname; sem entrada, vale o automático. */
  sites: Record<string, SiteOverride>;
}

export const SETTINGS_KEY = 'settings';

export const DEFAULT_SETTINGS: Readonly<Settings> = {
  enabled: true,
  detectDarkPages: true,
  preset: 'skuro',
  brightness: 100,
  contrast: 100,
  sepia: 0,
  grayscale: 0,
  sites: {},
};

export function withDefaults(stored: unknown): Settings {
  const settings = { ...DEFAULT_SETTINGS, ...(stored as Partial<Settings> | undefined) };
  // Um preset pode deixar de existir entre versões.
  if (!isPresetId(settings.preset)) settings.preset = DEFAULT_SETTINGS.preset;
  return settings;
}

export async function loadSettings(): Promise<Settings> {
  const items = await chrome.storage.local.get(SETTINGS_KEY);
  return withDefaults(items[SETTINGS_KEY]);
}

export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}

export function shouldDarken(settings: Settings, site: string, pageIsDark: boolean): boolean {
  if (!settings.enabled) return false;
  const override = settings.sites[site];
  if (override) return override === 'on';
  return !(settings.detectDarkPages && pageIsDark);
}

/** Retorna os overrides após o usuário ligar ou desligar o tema em um site. */
export function setSite(
  settings: Settings,
  site: string,
  darken: boolean,
  pageIsDark: boolean,
): Settings {
  const sites = Object.fromEntries(Object.entries(settings.sites).filter(([key]) => key !== site));
  const automatic = shouldDarken({ ...settings, sites, enabled: true }, site, pageIsDark);
  if (darken !== automatic) sites[site] = darken ? 'on' : 'off';
  return { ...settings, sites };
}
