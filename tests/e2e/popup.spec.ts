import { expect, test } from './fixtures.ts';

const LANGUAGES = {
  en: { lang: 'en', mode: 'Mode' },
  pt_BR: { lang: 'pt-BR', mode: 'Modo' },
  es: { lang: 'es', mode: 'Modo' },
  // No translation: falls back to English.
  ja: { lang: 'en', mode: 'Mode' },
};

for (const [uiLanguage, { lang, mode }] of Object.entries(LANGUAGES)) {
  test.describe(`browser in ${uiLanguage}`, () => {
    test.use({ uiLanguage });

    test("translates the popup and fits Chrome's maximum size", async ({
      page,
      host,
      openPopup,
    }) => {
      const url = new URL(await host({ '/': { body: '<h1>Page</h1>' } }));
      url.hostname = `${'very-long-subdomain'.repeat(2)}.localhost`;
      await page.goto(url.href);
      const popup = await openPopup();
      await expect(popup.locator('html')).toHaveAttribute('lang', lang);
      await expect(popup.getByRole('tablist', { name: mode, exact: true })).toBeVisible();
      for (const tab of await popup.getByRole('tab').all()) {
        await tab.click();
        const spill = await popup
          .locator('[data-slot=tabs-content][data-state=active]')
          .evaluate((panel) => {
            const limit = panel.getBoundingClientRect().bottom + 1;
            return [...panel.querySelectorAll('*')].filter(
              (el) => el.getBoundingClientRect().bottom > limit,
            ).length;
          });
        expect(spill).toBe(0);
      }
      // With this section open, the popup is as tall as it gets.
      await popup.locator('[data-slot=collapsible-trigger]').click();
      await popup.getByRole('slider').first().press('Home');

      const width = await popup.evaluate(() => [
        document.body.scrollWidth,
        document.body.offsetWidth,
      ]);
      expect(width).toEqual([320, 320]);
      // The site name may be truncated with an ellipsis; other text may not.
      const clipped = await popup.locator('main *:not([title])').evaluateAll((els) =>
        els
          .filter((el) => el.childElementCount === 0 && getComputedStyle(el).display !== 'inline')
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.outerHTML),
      );
      expect(clipped).toEqual([]);
      // All text uses the extension's font, not the one Chrome imposes.
      const fonts = await popup
        .locator('main *')
        .evaluateAll((els) => [...new Set(els.map((el) => getComputedStyle(el).fontFamily))]);
      expect(fonts).toHaveLength(1);
      expect(fonts[0]).toContain('Geist');
      const box = await popup.locator('body').boundingBox();
      expect(box?.height).toBeLessThanOrEqual(600);
    });
  });
}

test('shows the shortcut registered in Chrome', async ({ openPopup }) => {
  const popup = await openPopup();
  await popup.getByRole('button', { name: 'Adjustments' }).click();
  await expect(popup.locator('kbd')).toHaveText('Alt+Shift+K');
});

test('opens even if the page is frozen', async ({ page, host, openPopup }) => {
  await page.goto(await host({ '/': { body: '<h1>Page</h1>' } }));
  await page.evaluate(() => {
    setTimeout(() => {
      const end = Date.now() + 4000;
      while (Date.now() < end);
    });
  });
  const popup = await openPopup();
  await expect(popup.getByText('127.0.0.1')).toBeVisible({ timeout: 2000 });
  await expect(popup.getByRole('status')).toHaveText('Dark mode on', { timeout: 8000 });
});
