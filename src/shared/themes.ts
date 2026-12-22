import { auraColors, type Seed } from './aura.ts';

export interface ThemeColors {
  background: string;
  text: string;
}

/**
 * - `aura`: cores geradas a partir da marca de cada site.
 * - `paper`: página inteira em tons de cinza, para leitura.
 * - `tone`: um dos tons fixos.
 */
export type ThemeMode = 'aura' | 'paper' | 'tone';

export const THEME_MODES: readonly ThemeMode[] = ['aura', 'paper', 'tone'];

/** `accent` só identifica o tom no seletor, já que os fundos são todos parecidos. */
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

/** Sem preto nem branco puros, para não ofuscar. */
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

/** Sem uma cor marcante no site, a Aura usa o tom neutro. */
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
