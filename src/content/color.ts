export interface Color {
  r: number;
  g: number;
  b: number;
  a: number;
}

let context: OffscreenCanvasRenderingContext2D | null | undefined;

/** Parses a computed color; formats such as `oklch()` are converted through a canvas. */
export function parseColor(css: string): Color {
  const rgb = /^rgba?\(([\d.]+), ([\d.]+), ([\d.]+)(?:, ([\d.]+))?\)$/.exec(css);
  if (rgb) {
    return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]), a: Number(rgb[4] ?? 1) };
  }
  context ??= new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
  if (!context) return { r: 0, g: 0, b: 0, a: 0 };
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = 'transparent';
  context.fillStyle = css;
  context.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0, a = 0] = context.getImageData(0, 0, 1, 1).data;
  return { r, g, b, a: a / 255 };
}

export function isDarkColor({ r, g, b }: Color): boolean {
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 < 0.4;
}
