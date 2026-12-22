import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const root = join(import.meta.dirname, '..');

// Em tamanhos pequenos, usa um desenho simplificado. A Chrome Web Store pede 16px de margem no 128.
const ICONS = [
  { size: 16, source: 'icon-small.svg', margin: 0 },
  { size: 32, source: 'icon-small.svg', margin: 0 },
  { size: 48, source: 'icon.svg', margin: 0 },
  { size: 128, source: 'icon.svg', margin: 16 },
];

const browser = await chromium.launch({ channel: 'chromium' });
const page = await browser.newPage();
for (const { size, source, margin } of ICONS) {
  const svg = readFileSync(join(root, 'assets', source), 'utf8');
  const side = size - margin * 2;
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(
    `<style>body { margin: ${margin}px } svg { display: block; width: ${side}px; height: ${side}px }</style>${svg}`,
  );
  await page.screenshot({
    path: join(root, 'public/icons', `icon-${size}.png`),
    omitBackground: true,
  });
}
await browser.close();
