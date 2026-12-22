import { oklchToHex, rgbToOklch, type Oklch } from './oklch.ts';
import type { ThemeColors } from './themes.ts';

/** Brand color of a site, from which the Aura theme is generated. */
export type Seed = Oklch;

/** Below this, a color looks gray and does not identify a site. */
const MIN_CHROMA = 0.06;
const HUE_BINS = 24;
/** Minimum colored fraction of the icon, to ignore antialiasing and small details. */
const MIN_COVERAGE = 0.04;

export function seedFromRgb(r: number, g: number, b: number): Seed | null {
  const color = rgbToOklch(r, g, b);
  return color.c >= MIN_CHROMA ? color : null;
}

/** Dominant color of an icon (RGBA pixels), ignoring transparency, white, black and gray. */
export function seedFromPixels(pixels: Uint8ClampedArray): Seed | null {
  const bins = Array.from({ length: HUE_BINS }, () => ({ weight: 0, l: 0, a: 0, b: 0 }));
  let opaque = 0;
  let colored = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    const [r = 0, g = 0, b = 0, alpha = 0] = pixels.subarray(i, i + 4);
    if (alpha < 128) continue;
    opaque++;
    const seed = seedFromRgb(r, g, b);
    if (!seed) continue;
    colored++;
    const bin = bins[Math.floor(((seed.h + Math.PI) / (2 * Math.PI)) * HUE_BINS) % HUE_BINS];
    if (!bin) continue;
    bin.weight += seed.c;
    bin.l += seed.l * seed.c;
    bin.a += Math.cos(seed.h) * seed.c * seed.c;
    bin.b += Math.sin(seed.h) * seed.c * seed.c;
  }
  if (opaque === 0 || colored / opaque < MIN_COVERAGE) return null;

  const { weight, l, a, b } = bins.reduce((best, bin) => (bin.weight > best.weight ? bin : best));
  return { l: l / weight, c: Math.hypot(a, b) / weight, h: Math.atan2(b, a) };
}

/** Builds a theme with the site's hue and fixed lightness, which guarantees readability. */
export function auraColors({ c, h }: Seed): ThemeColors {
  return {
    background: oklchToHex({ l: 0.205, c: Math.min(c * 0.16, 0.026), h }),
    text: oklchToHex({ l: 0.925, c: Math.min(c * 0.08, 0.012), h }),
  };
}
