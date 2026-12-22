import { describe, expect, it } from 'vitest';
import { auraColors, seedFromPixels, seedFromRgb } from '../src/shared/aura.ts';
import { oklchToHex, rgbToOklch } from '../src/shared/oklch.ts';
import { DEFAULT_SETTINGS, withDefaults } from '../src/shared/settings.ts';
import { getThemeColors, PAPERS, TONES } from '../src/shared/themes.ts';

function parseHex(hex: string): [number, number, number] {
  const [r = 0, g = 0, b = 0] = (hex.match(/[\da-f]{2}/g) ?? []).map((v) => parseInt(v, 16));
  return [r, g, b];
}

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = parseHex(hex).map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  return (luminance(a) + 0.05) / (luminance(b) + 0.05);
}

function pixels(...colors: [r: number, g: number, b: number, a: number, count: number][]) {
  return new Uint8ClampedArray(
    colors.flatMap(([r, g, b, a, count]) =>
      Array.from({ length: count }, () => [r, g, b, a]).flat(),
    ),
  );
}

it.each(['#000000', '#ffffff', '#ff0000', '#0a66c2', '#ffc857'])(
  'converts %s without loss',
  (hex) => {
    expect(oklchToHex(rgbToOklch(...parseHex(hex)))).toBe(hex);
  },
);

it.each(Object.entries({ ...TONES, ...PAPERS }))('%s has AAA contrast', (_, colors) => {
  const [lighter, darker] = [colors.text, colors.background].sort(
    (a, b) => luminance(b) - luminance(a),
  );
  expect(contrast(lighter ?? '', darker ?? '')).toBeGreaterThanOrEqual(7);
});

describe('Aura', () => {
  it('has AAA contrast for any brand color and keeps its hue', () => {
    for (let degrees = 0; degrees < 360; degrees += 5) {
      for (const c of [0.06, 0.15, 0.32]) {
        const h = (degrees * Math.PI) / 180;
        const { background, text } = auraColors({ l: 0.6, c, h });
        expect(contrast(text, background), background).toBeGreaterThanOrEqual(7);
        const drift = Math.cos(rgbToOklch(...parseHex(background)).h - h);
        expect(drift, background).toBeGreaterThan(0.95);
      }
    }
  });

  it('finds the dominant color of an icon', () => {
    const seed = seedFromPixels(
      pixels(
        [255, 255, 255, 255, 600],
        [255, 0, 0, 255, 200],
        [0, 90, 255, 255, 60],
        [0, 255, 0, 0, 900],
      ),
    );
    expect(seed?.h).toBeCloseTo(rgbToOklch(255, 0, 0).h, 1);
  });

  it('ignores icons without a distinctive color', () => {
    expect(seedFromPixels(pixels([20, 20, 20, 255, 500], [255, 0, 0, 255, 5]))).toBeNull();
    expect(seedFromPixels(pixels([0, 0, 0, 0, 100]))).toBeNull();
    expect(seedFromRgb(30, 35, 39)).toBeNull();
  });

  it('uses the neutral tone when the site has no color', () => {
    expect(getThemeColors(DEFAULT_SETTINGS, null)).toBe(TONES.neutral);
  });
});

it('goes back to defaults when the saved theme does not exist', () => {
  expect(withDefaults({ theme: 'removed', tone: 'removed', paperTone: 'x' })).toEqual(
    DEFAULT_SETTINGS,
  );
  expect(withDefaults({ theme: 'tone', tone: 'nord' })).toMatchObject({
    theme: 'tone',
    tone: 'nord',
  });
});
