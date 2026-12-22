export interface PresetColors {
  background: string;
  text: string;
}

export const PRESETS = {
  skuro: { background: '#181a1b', text: '#e8e6e3' },
  oled: { background: '#000000', text: '#e4e4e7' },
  soft: { background: '#2b2d31', text: '#dcdde0' },
  warm: { background: '#211b15', text: '#eadcc6' },
  midnight: { background: '#0f172a', text: '#dbe4f0' },
  forest: { background: '#14201b', text: '#d9e6dd' },
  nord: { background: '#2e3440', text: '#e5e9f0' },
  dracula: { background: '#282a36', text: '#f8f8f2' },
} as const satisfies Record<string, PresetColors>;

export type PresetId = keyof typeof PRESETS;

export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];

export function isPresetId(value: unknown): value is PresetId {
  return typeof value === 'string' && Object.hasOwn(PRESETS, value);
}
