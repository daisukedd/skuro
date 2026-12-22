import { auraColors, type Seed } from './aura.ts';

export interface ThemeColors {
  background: string;
  text: string;
}

/**
 * - `aura`: colors generated from each site's brand.
 * - `paper`: the whole page in shades of gray, for reading.
 * - `tone`: one of the fixed tones.
 */
export type ThemeMode = 'aura' | 'paper' | 'tone';

export const THEME_MODES: readonly ThemeMode[] = ['aura', 'paper', 'tone'];

/** `accent` only identifies the tone in the picker, since the backgrounds all look alike. */
export const TONES = {
  neutral: { background: '#181a1b', text: '#e8e6e3', accent: '#8f8f8f' },
  black: { background: '#000000', text: '#e4e4e7', accent: '#ededed' },
  soft: { background: '#2b2d31', text: '#dcdde0', accent: '#b9bdc6' },
  warm: { background: '#211b15', text: '#eadcc6', accent: '#e6b577' },
  midnight: { background: '#0f172a', text: '#dbe4f0', accent: '#8ab4f8' },
  forest: { background: '#14201b', text: '#d9e6dd', accent: '#86cfa3' },
  nord: { background: '#2e3440', text: '#e5e9f0', accent: '#88c0d0' },
  dracula: { background: '#282a36', text: '#f8f8f2', accent: '#caa9fa' },
} as const satisfies Record<string, ThemeColors & { accent: string }>;

export type ToneId = keyof typeof TONES;

export const TONE_IDS = Object.keys(TONES) as ToneId[];

/** No pure black or white, to avoid glare. */
export const PAPERS = {
  dark: { background: '#1c1c1c', text: '#cecece' },
  light: { background: '#d6d6d6', text: '#232323' },
} as const satisfies Record<string, ThemeColors>;

export type PaperTone = keyof typeof PAPERS;

export interface ThemeChoice {
  theme: ThemeMode;
  tone: ToneId;
  paperTone: PaperTone;
}

/** On sites without a distinctive color, Aura uses the neutral tone. */
export function getThemeColors(
  { theme, tone, paperTone }: ThemeChoice,
  seed: Seed | null,
): ThemeColors {
  switch (theme) {
    case 'aura':
      return seed ? auraColors(seed) : TONES.neutral;
    case 'paper':
      return PAPERS[paperTone];
    case 'tone':
      return TONES[tone];
  }
}
