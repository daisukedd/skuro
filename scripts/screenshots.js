import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

// Generates the README images from the real extension. Requires `npm run build` first.
const root = join(import.meta.dirname, '..');
const dist = join(root, 'dist');
const output = join(root, 'docs/images');
const VIEWPORT = { width: 960, height: 600 };
const LOAD_TIME = 5000;

const context = await chromium.launchPersistentContext('', {
  channel: 'chromium',
  colorScheme: 'light',
  deviceScaleFactor: 2,
  viewport: VIEWPORT,
  env: { ...process.env, LANGUAGE: 'en' },
  args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
});
const worker = context.serviceWorkers()[0] ?? (await context.waitForEvent('serviceworker'));
const configure = (settings) =>
  worker.evaluate((value) => chrome.storage.local.set({ settings: value }), settings);
const toDataUrl = (image) => `data:image/png;base64,${image.toString('base64')}`;

/** Captures a page once per settings, loading it a single time. */
async function captureSite(url, ...variants) {
  const page = await context.newPage();
  const images = [];
  for (const [index, settings] of variants.entries()) {
    await configure(settings);
    if (index === 0) await page.goto(url);
    await page.waitForTimeout(LOAD_TIME);
    images.push(toDataUrl(await page.screenshot()));
  }
  await page.close();
  return images;
}

async function capturePopup(url, settings, { expanded = false } = {}) {
  await configure(settings);
  const site = await context.newPage();
  await site.goto(url);
  await site.waitForTimeout(LOAD_TIME);
  const popup = await context.newPage();
  await popup.setViewportSize({ width: 320, height: 600 });
  await popup.addInitScript(() => {
    const query = chrome.tabs.query.bind(chrome.tabs);
    chrome.tabs.query = async () => query({ url: 'https://*/*' });
  });
  await popup.goto(new URL('/popup/index.html', worker.url()).href);
  await popup.locator('[role=status]', { hasText: /\w/ }).waitFor();
  if (expanded) await popup.locator('[data-slot=collapsible-trigger]').click();
  await popup.waitForTimeout(500);
  const image = toDataUrl(await popup.locator('main').screenshot());
  await popup.close();
  await site.close();
  return image;
}

/** Lays out captures side by side, with captions, on a transparent background. */
async function compose(name, shots, width) {
  await configure({ enabled: false });
  const page = await context.newPage();
  const figures = shots.map(
    ({ image, caption }) =>
      `<figure><img src="${image}"><figcaption>${caption}</figcaption></figure>`,
  );
  await page.setContent(`<style>
    body { margin: 0; font: 500 15px system-ui, sans-serif; color: #8b8b8b }
    main { display: inline-flex; gap: 20px; align-items: flex-start; padding: 4px }
    figure { margin: 0; text-align: center }
    img { display: block; width: ${width}px; border-radius: 10px; box-shadow: 0 0 0 1px #8886 }
    figcaption { margin-top: 12px }
  </style><main>${figures.join('')}</main>`);
  await page
    .locator('main')
    .screenshot({ path: join(output, `${name}.png`), omitBackground: true });
  await page.close();
}

mkdirSync(output, { recursive: true });
// The site fixes are written to storage right after installation.
await new Promise((resolve) => setTimeout(resolve, 2500));

const DEBIAN = 'https://www.debian.org/';
await compose(
  'popup',
  [
    { image: await capturePopup(DEBIAN, { theme: 'aura' }), caption: 'Aura' },
    { image: await capturePopup(DEBIAN, { theme: 'paper' }), caption: 'Paper' },
    {
      image: await capturePopup(
        DEBIAN,
        { sites: { 'www.debian.org': { look: { theme: 'tone', tone: 'nord' } } } },
        { expanded: true },
      ),
      caption: 'Tone, saved as a site preset',
    },
  ],
  320,
);

const AURA_SITES = {
  'news.ycombinator.com': 'https://news.ycombinator.com/newsguidelines.html',
  'postgresql.org': 'https://www.postgresql.org/about/',
  'debian.org': 'https://www.debian.org/intro/about',
};
const aura = [];
for (const [caption, url] of Object.entries(AURA_SITES)) {
  const [image] = await captureSite(url, { theme: 'aura' });
  aura.push({ image, caption });
}
await compose('aura', aura, 460);

const [original, dark, light] = await captureSite(
  'https://www.rust-lang.org/',
  { enabled: false },
  { theme: 'paper' },
  { theme: 'paper', paperTone: 'light' },
);
await compose(
  'paper',
  [
    { image: original, caption: 'Original' },
    { image: dark, caption: 'Paper, dark' },
    { image: light, caption: 'Paper, light' },
  ],
  460,
);
await context.close();
