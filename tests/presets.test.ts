import { expect, it } from 'vitest';
import { PRESETS } from '../src/shared/presets.ts';
import { withDefaults } from '../src/shared/settings.ts';

function luminance(hex: string): number {
  const [r = 0, g = 0, b = 0] = (hex.match(/[\da-f]{2}/g) ?? []).map((channel) => {
    const value = parseInt(channel, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

it.each(Object.entries(PRESETS))('%s tem contraste AAA entre texto e fundo', (_, colors) => {
  const ratio = (luminance(colors.text) + 0.05) / (luminance(colors.background) + 0.05);
  expect(ratio).toBeGreaterThanOrEqual(7);
});

it('volta ao preset padrão quando o salvo não existe', () => {
  expect(withDefaults({ preset: 'removido' }).preset).toBe('skuro');
  expect(withDefaults({ preset: 'nord' }).preset).toBe('nord');
});
