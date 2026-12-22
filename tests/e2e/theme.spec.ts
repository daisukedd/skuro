import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

const WHITE = 'rgb(255, 255, 255)';
const CONTENT = '<h1>Title</h1><p>Text</p>'.repeat(30);

function page(styles: string, body = CONTENT, head = '') {
  return `<!doctype html><html><head><style>${styles}</style>${head}</head><body>${body}</body></html>`;
}

const LIGHT = 'body { background: #fff; color: #111; }';

async function style(page: Page, selector: string, property: string): Promise<string> {
  return page
    .locator(selector)
    .first()
    .evaluate((el, name) => getComputedStyle(el).getPropertyValue(name), property);
}

async function rgb(page: Page, selector: string, property: string): Promise<number[]> {
  const value = await style(page, selector, property);
  // Transparent does not count as dark.
  if (value === 'rgba(0, 0, 0, 0)') return [255, 255, 255];
  return (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
}

async function lightness(page: Page, selector: string, property: string): Promise<number> {
  const channels = await rgb(page, selector, property);
  return (Math.max(...channels) + Math.min(...channels)) / 510;
}

async function expectDark(page: Page, selector: string) {
  await expect.poll(() => lightness(page, selector, 'background-color')).toBeLessThan(0.3);
}

test('darkens the background and lightens the text', async ({ page: tab, host }) => {
  await tab.goto(await host({ '/': { body: page(LIGHT) } }));
  await expectDark(tab, 'body');
  expect(await lightness(tab, 'p', 'color')).toBeGreaterThan(0.7);
});

test('preserves layout, images and accent hues', async ({ page: tab, host, configure }) => {
  const url = await host({
    '/': {
      body: page(
        `${LIGHT} button { background: #0a66c2; color: #fff; border: 2px solid #084; padding: 9px }
         .grid { display: grid; grid-template-columns: 1fr 2fr; gap: 8px }`,
        `<div class="grid"><button>Ok</button><img width="80" height="40"
          src="data:image/gif;base64,R0lGODlhAQABAIAAAP8AAAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw=="></div>${CONTENT}`,
      ),
    },
  });
  const layout = () =>
    tab
      .locator('body *')
      .evaluateAll((els) => els.map((el) => JSON.stringify(el.getBoundingClientRect())));

  await configure({ enabled: false });
  await tab.goto(url);
  const original = await layout();

  await configure({ enabled: true });
  await expectDark(tab, 'body');
  expect(await layout()).toEqual(original);
  expect(await style(tab, 'img', 'filter')).toBe('none');
  const [r = 0, g = 0, b = 0] = await rgb(tab, 'button', 'background-color');
  expect(b).toBeGreaterThan(g);
  expect(g).toBeGreaterThan(r);
});

test('works with strict CSP, cross-origin CSS, variables and CSS-in-JS', async ({
  page: tab,
  host,
}) => {
  const cdn = await host({
    '/cdn.css': {
      type: 'text/css',
      body: ':root { --surface: #fafafa } .card { background: var(--surface); color: #222 }',
    },
  });
  const url = await host({
    '/': {
      csp: `default-src 'none'; script-src 'self'; style-src 'self' ${cdn} 'nonce-app'`,
      body: `<!doctype html><html><head><link rel="stylesheet" href="${cdn}/cdn.css">
        <link rel="stylesheet" href="/site.css"><script defer src="/app.js"></script></head>
        <body><div class="card">Card</div><div class="late">Late</div>${CONTENT}</body></html>`,
    },
    '/site.css': { type: 'text/css', body: LIGHT },
    '/app.js': {
      type: 'text/javascript',
      body: `setTimeout(() => {
        const style = document.createElement('style');
        style.nonce = 'app';
        document.head.append(style);
        style.sheet.insertRule('.late { background: #fefefe }');
        window.sheetCount = document.styleSheets.length;
      }, 500);`,
    },
  });
  await tab.goto(url);
  await expectDark(tab, '.card');
  await expectDark(tab, '.late');
  // The extension's styles are invisible to page scripts.
  expect(await tab.evaluate(() => (window as { sheetCount?: number }).sheetCount)).toBe(3);
});

test('reaches Shadow DOM with adoptedStyleSheets', async ({ page: tab, host }) => {
  await tab.goto(
    await host({
      '/': {
        body: page(
          LIGHT,
          `<x-card></x-card>${CONTENT}<script>
            customElements.define('x-card', class extends HTMLElement {
              connectedCallback() {
                const sheet = new CSSStyleSheet();
                sheet.replaceSync('div { background: #fff; color: #000 }');
                const root = this.attachShadow({ mode: 'open' });
                root.innerHTML = '<div class="inner">Shadow</div>';
                root.adoptedStyleSheets = [sheet];
              }
            });
          </script>`,
        ),
      },
    }),
  );
  await expectDark(tab, '.inner');
});

test('non-Latin or invalid SVGs do not interrupt the theme', async ({ page: tab, host }) => {
  const errors: Error[] = [];
  tab.on('pageerror', (error) => errors.push(error));
  const logo = (content: string) =>
    `<a class="logo" href="/"><svg class="logo" width="90" height="30">${content}</svg></a>`;
  const body = `${logo('<text y="20" fill="#000">Ação → €</text>')}${logo('<use fill="#000" xlink:href="#x"></use>')}
    <div class="after" style="background: #fff">After</div>${CONTENT}`;
  await tab.goto(await host({ '/': { body: page(LIGHT, body) } }));
  await expectDark(tab, '.after');
  await tab.waitForTimeout(500);
  expect(errors).toEqual([]);
});

test('switches themes completely, without a light flash', async ({
  page: tab,
  host,
  configure,
}) => {
  const errors: Error[] = [];
  tab.on('pageerror', (error) => errors.push(error));
  const cdn = await host({
    '/cdn.css': { type: 'text/css', body: '.cdn { background: #fff; color: #222 }' },
  });
  const url = await host({
    '/': {
      body: page(
        `${LIGHT} .channels { background: rgb(var(--white)) }
         .inline-var { background: rgb(var(--paper)) }`,
        `<div class="cdn">CDN</div><div class="channels">Channels</div><div class="adopted">Sheet</div>
         <div class="inline-var">Variable</div>
         <x-later></x-later>${CONTENT}
         <script>
           document.documentElement.style.setProperty('--paper', '255, 255, 255');
           const sheet = new CSSStyleSheet();
           sheet.replaceSync(':root { --white: 255, 255, 255 } .adopted { background: #fff }');
           document.adoptedStyleSheets = [sheet];
           setTimeout(() => customElements.define('x-later', class extends HTMLElement {}), 2500);
         </script>`,
        `<link rel="stylesheet" href="${cdn}/cdn.css">`,
      ),
    },
  });
  await configure({ theme: 'tone', tone: 'nord' });
  await tab.goto(url);
  const selectors = ['body', '.cdn', '.channels', '.adopted', '.inline-var'];
  const colors = () => Promise.all(selectors.map((s) => style(tab, s, 'background-color')));
  await expect.poll(colors).toEqual(selectors.map(() => 'rgb(46, 52, 64)'));

  // Records the brightest color painted on each frame during the switch.
  await tab.evaluate((list) => {
    const state = window as unknown as { brightest: number };
    state.brightest = 0;
    const sample = () => {
      for (const selector of list) {
        const element = document.querySelector(selector);
        if (!element) continue;
        const [r, g, b, a] = (getComputedStyle(element).backgroundColor.match(/[\d.]+/g) ?? []).map(
          Number,
        );
        if (a !== 0) state.brightest = Math.max(state.brightest, r ?? 0, g ?? 0, b ?? 0);
      }
      requestAnimationFrame(sample);
    };
    sample();
  }, selectors);

  await configure({ theme: 'tone', tone: 'black' });
  await expect.poll(colors).toEqual(selectors.map(() => 'rgb(0, 0, 0)'));
  await tab.waitForTimeout(2500);
  expect(await colors()).toEqual(selectors.map(() => 'rgb(0, 0, 0)'));
  const brightest = await tab.evaluate(
    () => (window as unknown as { brightest: number }).brightest,
  );
  expect(brightest).toBeLessThan(100);
  expect(errors).toEqual([]);
});

test('restores the original colors when turned off', async ({ page: tab, host, configure }) => {
  await tab.goto(
    await host({ '/': { body: page(LIGHT, `<b style="color: #123456">b</b>${CONTENT}`) } }),
  );
  await expectDark(tab, 'body');
  await configure({ enabled: false });
  await expect.poll(() => style(tab, 'body', 'background-color')).toBe(WHITE);
  expect(await style(tab, 'b', 'color')).toBe('rgb(18, 52, 86)');
  await expect(tab.locator('.darkreader')).toHaveCount(0);
});

test.describe('pages that are already dark', () => {
  const DARK = 'rgb(20, 30, 60)';
  const cases = {
    'background on body': [`body { background: ${DARK}; color: #eee }`, CONTENT],
    'background on a container': [
      `body { margin: 0 } #app { min-height: 100vh; background: ${DARK}; color: #eee }`,
      `<div id="app">${CONTENT}</div>`,
    ],
    'with transitions': [
      `* { transition: all .5s } body { background: ${DARK}; color: #eee }`,
      CONTENT,
    ],
  } as const;

  for (const [name, [css, body]] of Object.entries(cases)) {
    test(`keeps the colors: ${name}`, async ({ page: tab, host }) => {
      await tab.goto(await host({ '/': { body: page(css, body) } }));
      await expect(tab.locator('html[data-darkreader-mode]')).toHaveCount(0);
      await tab.waitForTimeout(1000);
      await expect(tab.locator('html[data-darkreader-mode]')).toHaveCount(0);
      const target = body === CONTENT ? 'body' : '#app';
      expect(await style(tab, target, 'background-color')).toBe(DARK);
    });
  }

  test('darkens a light page with a dark banner', async ({ page: tab, host }) => {
    const css = `${LIGHT} body { margin: 0 } .hero { height: 100vh; background: #000 }
      .content { background: #fff }`;
    await tab.goto(
      await host({
        '/': {
          body: page(css, `<div class="hero"></div><div class="content">${CONTENT}</div>`),
        },
      }),
    );
    await tab.waitForTimeout(1000);
    await expectDark(tab, '.content');
  });

  test("follows the site's own theme button", async ({ page: tab, host }) => {
    await tab.goto(
      await host({
        '/': {
          body: page(`${LIGHT} body { transition: background .3s }
            html.dark body { background: ${DARK}; color: #eee }`),
        },
      }),
    );
    await expectDark(tab, 'body');
    await tab.evaluate(() => {
      document.documentElement.classList.add('dark');
    });
    await expect.poll(() => style(tab, 'body', 'background-color')).toBe(DARK);
    await tab.evaluate(() => {
      document.documentElement.classList.remove('dark');
    });
    await expect(tab.locator('html[data-darkreader-mode]')).toHaveCount(1);
    await expectDark(tab, 'body');
  });
});

test('ignores a second injection into the same page', async ({ page: tab, host, worker }) => {
  await tab.goto(
    await host({ '/': { body: page(`${LIGHT} html.dark body { background: #101830 }`) } }),
  );
  await expectDark(tab, 'body');
  // Happens to tabs that are loading during installation.
  await worker.evaluate(async () => {
    const [tab] = await chrome.tabs.query({ url: 'http://127.0.0.1/*' });
    const target = { tabId: tab?.id ?? 0 };
    await chrome.scripting.executeScript({ target, files: ['page.js'], world: 'MAIN' });
    await chrome.scripting.executeScript({ target, files: ['content.js'] });
  });
  await tab.waitForTimeout(1000);
  const engine = tab.locator('html[data-darkreader-mode]');
  for (let i = 0; i < 3; i++) {
    await tab.evaluate(() => document.documentElement.classList.add('dark'));
    await expect(engine).toHaveCount(0);
    await tab.evaluate(() => document.documentElement.classList.remove('dark'));
    await expect(engine).toHaveCount(1);
    await expectDark(tab, 'body');
  }
});

test('the popup controls the theme and stores preferences', async ({
  page: tab,
  host,
  openPopup,
}) => {
  await tab.goto(await host({ '/': { body: page(LIGHT) } }));
  await expectDark(tab, 'body');
  const background = () => style(tab, 'body', 'background-color');

  const popup = await openPopup();
  const popupBackground = await style(popup, 'body', 'background-color');
  const site = popup.getByRole('switch', { name: 'Dark mode on 127.0.0.1' });
  await site.click();
  await expect.poll(background).toBe(WHITE);
  await expect(popup.getByRole('status')).toHaveText('Off for this site');
  await site.click();
  await expectDark(tab, 'body');

  await popup.getByRole('tab', { name: 'Tone' }).click();
  await popup.getByRole('radio', { name: 'Black' }).click();
  await expect.poll(background).toBe('rgb(0, 0, 0)');
  await popup.getByRole('radio', { name: 'Nord' }).click();
  await expect.poll(background).toBe('rgb(46, 52, 64)');
  // The extension's UI has its own colors, which do not follow the theme.
  expect(await style(popup, 'body', 'background-color')).toBe(popupBackground);

  const adjustments = popup.getByRole('button', { name: 'Adjustments' });
  const brightness = popup.getByRole('slider', { name: 'Brightness' });
  await adjustments.click();
  await brightness.press('Home');
  await expect.poll(background).not.toBe('rgb(46, 52, 64)');

  await popup.reload();
  await expect(popup.getByRole('radio', { name: 'Nord' })).toBeChecked();
  await adjustments.click();
  await expect(brightness).toHaveAttribute('aria-valuenow', '50');
  await popup.getByRole('button', { name: 'Reset' }).click();
  await expect.poll(background).toBe('rgb(46, 52, 64)');

  await popup.getByRole('button', { name: 'Dark mode on all sites' }).click();
  await expect.poll(background).toBe(WHITE);
});

test('applies a tone picked on a site that is already dark', async ({
  page: tab,
  host,
  openPopup,
}) => {
  await tab.goto(await host({ '/': { body: page('body { background: #121212; color: #eee }') } }));
  await tab.waitForTimeout(800);
  const popup = await openPopup();
  await expect(popup.getByRole('status')).toHaveText('Already dark, original colors kept');
  await popup.getByRole('tab', { name: 'Tone' }).click();
  await popup.getByRole('radio', { name: 'Nord' }).click();
  await expect(popup.getByRole('status')).toHaveText('Dark mode on');
  await expect.poll(() => style(tab, 'body', 'background-color')).not.toBe('rgb(18, 18, 18)');
  await popup.getByRole('switch', { name: 'Dark mode on 127.0.0.1' }).click();
  await expect.poll(() => style(tab, 'body', 'background-color')).toBe('rgb(18, 18, 18)');
});

test('saves a preset for a single site', async ({ page: tab, host, openPopup, context }) => {
  const url = await host({ '/': { body: page(LIGHT) } });
  await tab.goto(url);
  const popup = await openPopup();
  await popup.getByRole('switch', { name: 'Preset for this site' }).click();
  await popup.getByRole('tab', { name: 'Tone' }).click();
  await popup.getByRole('radio', { name: 'Black' }).click();
  await expect.poll(() => style(tab, 'body', 'background-color')).toBe('rgb(0, 0, 0)');

  // `localhost` is another site and keeps the shared settings.
  const other = await context.newPage();
  await other.goto(url.replace('127.0.0.1', 'localhost'));
  await expect.poll(() => style(other, 'body', 'background-color')).toBe('rgb(24, 26, 27)');

  await popup.reload();
  await expect(popup.getByRole('radio', { name: 'Black' })).toBeChecked();
  await tab.reload();
  await expect.poll(() => style(tab, 'body', 'background-color')).toBe('rgb(0, 0, 0)');
  await popup.getByRole('switch', { name: 'Preset for this site' }).click();
  await expect.poll(() => style(tab, 'body', 'background-color')).toBe('rgb(24, 26, 27)');
});

test.describe('Aura', () => {
  const NEUTRAL = 'rgb(24, 26, 27)';
  const icon = (color: string) => ({
    type: 'image/svg+xml',
    body: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"><path fill="${color}" d="M0 0h8v8H0z"/></svg>`,
  });
  const linkIcon = '<link rel="icon" href="/icon.svg">';
  const background = (tab: Page) => () => rgb(tab, 'body', 'background-color');

  test('uses the icon color and applies it right away on the next visit', async ({
    page: tab,
    host,
  }) => {
    const url = await host({
      '/': {
        body: page(
          `${LIGHT} :root { --white: 255, 255, 255 } .channels { background: rgb(var(--white)) }`,
          `<div class="channels">Card</div>${CONTENT}`,
          linkIcon,
        ),
      },
      '/icon.svg': icon('#e00000'),
    });
    await tab.goto(url);
    await expect
      .poll(async () => {
        const [r = 0, g = 0] = await background(tab)();
        return r - g;
      })
      .toBeGreaterThan(10);
    await expectDark(tab, 'body');
    // Colors stored as channels follow the switch too.
    const card = () => style(tab, '.channels', 'background-color');
    await expect.poll(card).toBe(await style(tab, 'body', 'background-color'));

    const aura = await style(tab, 'body', 'background-color');
    await tab.reload({ waitUntil: 'commit' });
    await tab.locator('p').first().waitFor();
    expect(await style(tab, 'body', 'background-color')).toBe(aura);
  });

  test('does not wait for the page to finish loading', async ({ page: tab, host }) => {
    const png = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgWOAAAAGEAOHRqgTyAAAAAElFTkSuQmCC',
      'base64',
    );
    const url = await host({
      '/': {
        body: page(LIGHT, `<img src="/never">${CONTENT}`, '<link rel="icon" href="/icon.png">'),
      },
      '/icon.png': { type: 'image/png', body: png },
      '/never': { body: '', hang: true },
    });
    await tab.goto(url, { waitUntil: 'commit' });
    await expect.poll(background(tab)).not.toEqual([24, 26, 27]);
    await expect.poll(background(tab)).not.toEqual([255, 255, 255]);
    expect(await tab.evaluate(() => document.readyState)).toBe('interactive');
  });

  test('prefers theme-color and extends it to iframes', async ({ page: tab, host }) => {
    const embed = await host({ '/': { body: page(LIGHT) } });
    const url = await host({
      '/': {
        body: page(
          LIGHT,
          `<iframe src="${embed}"></iframe>${CONTENT}`,
          `<meta name="theme-color" content="#0a66c2">${linkIcon}`,
        ),
      },
      '/icon.svg': icon('#e00000'),
    });
    await tab.goto(url);
    await expect
      .poll(async () => {
        const [r = 0, , b = 0] = await background(tab)();
        return b - r;
      })
      .toBeGreaterThan(10);
    const inner = tab.frameLocator('iframe').locator('body');
    await expect
      .poll(() => inner.evaluate((el) => getComputedStyle(el).backgroundColor))
      .toBe(await style(tab, 'body', 'background-color'));
  });

  test('stays neutral on sites without a distinctive color', async ({ page: tab, host }) => {
    await tab.goto(
      await host({
        '/': { body: page(LIGHT, CONTENT, linkIcon) },
        '/icon.svg': icon('#222222'),
      }),
    );
    await tab.waitForTimeout(2500);
    expect(await style(tab, 'body', 'background-color')).toBe(NEUTRAL);
  });
});

test.describe('Paper', () => {
  test('keeps colored text readable', async ({ page: tab, host, configure }) => {
    const colors = ['#c4170c', '#0645ad', '#006400', '#b8860b', '#800080'];
    const body = colors.map((c, i) => `<p class="c${i}" style="color: ${c}">Text</p>`).join('');
    const url = await host({ '/': { body: page(LIGHT, body + CONTENT) } });
    for (const paperTone of ['dark', 'light'] as const) {
      await configure({ theme: 'paper', paperTone });
      await tab.goto(url);
      await expect(tab.locator('html[data-darkreader-mode]')).toHaveCount(1);
      await tab.waitForTimeout(500);
      const luminance = async (selector: string, property: string) => {
        const [r = 0, g = 0, b = 0] = (await rgb(tab, selector, property)).map((v) =>
          v <= 10 ? v / 3294 : ((v / 255 + 0.055) / 1.055) ** 2.4,
        );
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const background = await luminance('body', 'background-color');
      for (const i of colors.keys()) {
        const text = await luminance(`.c${i}`, 'color');
        const ratio = (Math.max(text, background) + 0.05) / (Math.min(text, background) + 0.05);
        expect(ratio, `${colors[i]} on ${paperTone} paper`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  const RED_IMAGE =
    '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200"><path fill="red" d="M0 0h400v200H0z"/></svg>';

  /** Largest channel difference on screen: zero means only shades of gray. */
  async function screenStats(tab: Page) {
    const image = (await tab.screenshot()).toString('base64');
    return tab.evaluate(async (data) => {
      const bitmap = await createImageBitmap(
        await (await fetch(`data:image/png;base64,${data}`)).blob(),
      );
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d');
      if (!context) throw new Error('Canvas unavailable');
      context.drawImage(bitmap, 0, 0);
      const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
      let color = 0;
      let brightest = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        const channels = [...pixels.subarray(i, i + 3)];
        color = Math.max(color, Math.max(...channels) - Math.min(...channels));
        brightest = Math.max(brightest, ...channels);
      }
      return { color, brightest };
    }, image);
  }

  const site = async (
    host: (r: Record<string, { body: string; type?: string }>) => Promise<string>,
    css: string,
  ) => {
    const embed = await host({ '/': { body: page('body { background: #ff0; color: #00f }') } });
    return host({
      '/': {
        body: page(
          `${css} .fixed { position: fixed; bottom: 0; right: 0; background: #0a0; color: #fff }`,
          `<img src="/red.svg"><iframe src="${embed}"></iframe><p><a href="/">Link</a></p>
           <div class="fixed">Fixed</div>${CONTENT}`,
        ),
      },
      '/red.svg': { type: 'image/svg+xml', body: RED_IMAGE },
    });
  };

  for (const paperTone of ['dark', 'light'] as const) {
    test(`turns everything gray, without pure white: ${paperTone}`, async ({
      page: tab,
      host,
      configure,
    }) => {
      await configure({ theme: 'paper', paperTone });
      await tab.goto(await site(host, LIGHT));
      const background = paperTone === 'dark' ? 'rgb(28, 28, 28)' : 'rgb(214, 214, 214)';
      await expect.poll(() => style(tab, 'body', 'background-color')).toBe(background);
      await tab.waitForTimeout(800);
      const { color, brightest } = await screenStats(tab);
      expect(color).toBeLessThanOrEqual(2);
      expect(brightest).toBeLessThan(250);
      expect(await style(tab, 'p a', 'text-decoration-line')).toBe('underline');
      // The fixed element stays attached to the window, not to the document.
      const box = await tab.locator('.fixed').boundingBox();
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeCloseTo(720, 0);
    });
  }

  test('applies to dark sites and leaves no trace when turned off', async ({
    page: tab,
    host,
    configure,
  }) => {
    await configure({ theme: 'paper' });
    await tab.goto(await site(host, 'body { background: #0b1640; color: #eee }'));
    await tab.waitForTimeout(1000);
    await expect(tab.locator('html[data-darkreader-mode]')).toHaveCount(0);
    expect((await screenStats(tab)).color).toBeLessThanOrEqual(2);
    await configure({ theme: 'aura' });
    await expect.poll(() => style(tab, 'html', 'filter')).toBe('none');
    expect((await screenStats(tab)).color).toBeGreaterThan(100);
  });
});
