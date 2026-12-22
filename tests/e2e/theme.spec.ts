import type { Page } from '@playwright/test';
import { expect, test } from './fixtures.ts';

const WHITE = 'rgb(255, 255, 255)';
const CONTENT = '<h1>Título</h1><p>Texto</p>'.repeat(30);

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
  // Transparente não conta como escuro.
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

test('escurece o fundo e clareia o texto', async ({ page: tab, host }) => {
  await tab.goto(await host({ '/': { body: page(LIGHT) } }));
  await expectDark(tab, 'body');
  expect(await lightness(tab, 'p', 'color')).toBeGreaterThan(0.7);
});

test('preserva layout, imagens e o matiz das cores de destaque', async ({
  page: tab,
  host,
  configure,
}) => {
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

test('funciona com CSP rígida, CSS de outra origem, variáveis e CSS-in-JS', async ({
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
  // Os estilos da extensão ficam invisíveis para os scripts da página.
  expect(await tab.evaluate(() => (window as { sheetCount?: number }).sheetCount)).toBe(3);
});

test('alcança Shadow DOM com adoptedStyleSheets', async ({ page: tab, host }) => {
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

test('SVGs com acentos ou inválidos não interrompem o tema', async ({ page: tab, host }) => {
  const errors: Error[] = [];
  tab.on('pageerror', (error) => errors.push(error));
  const logo = (content: string) =>
    `<a class="logo" href="/"><svg class="logo" width="90" height="30">${content}</svg></a>`;
  const body = `${logo('<text y="20" fill="#000">Ação → €</text>')}${logo('<use fill="#000" xlink:href="#x"></use>')}
    <div class="after" style="background: #fff">Depois</div>${CONTENT}`;
  await tab.goto(await host({ '/': { body: page(LIGHT, body) } }));
  await expectDark(tab, '.after');
  await tab.waitForTimeout(500);
  expect(errors).toEqual([]);
});

test('restaura as cores originais ao ser desligada', async ({ page: tab, host, configure }) => {
  await tab.goto(
    await host({ '/': { body: page(LIGHT, `<b style="color: #123456">b</b>${CONTENT}`) } }),
  );
  await expectDark(tab, 'body');
  await configure({ enabled: false });
  await expect.poll(() => style(tab, 'body', 'background-color')).toBe(WHITE);
  expect(await style(tab, 'b', 'color')).toBe('rgb(18, 52, 86)');
  await expect(tab.locator('.darkreader')).toHaveCount(0);
});

test.describe('páginas que já são escuras', () => {
  const DARK = 'rgb(20, 30, 60)';
  const cases = {
    'fundo no body': [`body { background: ${DARK}; color: #eee }`, CONTENT],
    'fundo em um contêiner': [
      `body { margin: 0 } #app { min-height: 100vh; background: ${DARK}; color: #eee }`,
      `<div id="app">${CONTENT}</div>`,
    ],
    'com transições': [
      `* { transition: all .5s } body { background: ${DARK}; color: #eee }`,
      CONTENT,
    ],
  } as const;

  for (const [name, [css, body]] of Object.entries(cases)) {
    test(`mantém as cores: ${name}`, async ({ page: tab, host }) => {
      await tab.goto(await host({ '/': { body: page(css, body) } }));
      await expect(tab.locator('html[data-darkreader-mode]')).toHaveCount(0);
      await tab.waitForTimeout(1000);
      await expect(tab.locator('html[data-darkreader-mode]')).toHaveCount(0);
      const target = body === CONTENT ? 'body' : '#app';
      expect(await style(tab, target, 'background-color')).toBe(DARK);
    });
  }

  test('escurece uma página clara com banner escuro', async ({ page: tab, host }) => {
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

  test('acompanha o botão de tema do próprio site', async ({ page: tab, host }) => {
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

test('o popup controla o tema e guarda as preferências', async ({ page: tab, host, openPopup }) => {
  await tab.goto(await host({ '/': { body: page(LIGHT) } }));
  await expectDark(tab, 'body');
  const background = () => style(tab, 'body', 'background-color');

  const popup = await openPopup();
  const site = popup.getByRole('switch', { name: 'Modo escuro em 127.0.0.1' });
  await site.click();
  await expect.poll(background).toBe(WHITE);
  await expect(popup.getByRole('status')).toHaveText('Desligado neste site');
  await site.click();
  await expectDark(tab, 'body');

  await popup.getByRole('radio', { name: 'Preto' }).click();
  await expect.poll(background).toBe('rgb(0, 0, 0)');
  await popup.getByRole('radio', { name: 'Nord' }).click();
  await expect.poll(background).toBe('rgb(46, 52, 64)');

  const brightness = popup.getByRole('slider', { name: 'Brilho' });
  await brightness.press('Home');
  await expect.poll(background).not.toBe('rgb(46, 52, 64)');

  await popup.reload();
  await expect(popup.getByRole('radio', { name: 'Nord' })).toBeChecked();
  await expect(brightness).toHaveAttribute('aria-valuenow', '50');
  await popup.getByRole('button', { name: 'Restaurar' }).click();
  await expect.poll(background).toBe('rgb(46, 52, 64)');

  await popup.getByRole('switch', { name: 'Modo escuro', exact: true }).click();
  await expect.poll(background).toBe(WHITE);
});
