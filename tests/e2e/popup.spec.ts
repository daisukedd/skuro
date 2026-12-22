import { expect, test } from './fixtures.ts';

const LANGUAGES = {
  en: { lang: 'en', heading: 'Theme' },
  pt_BR: { lang: 'pt-BR', heading: 'Tema' },
  es: { lang: 'es', heading: 'Tema' },
  // Sem tradução: usa o inglês.
  ja: { lang: 'en', heading: 'Theme' },
};

for (const [uiLanguage, { lang, heading }] of Object.entries(LANGUAGES)) {
  test.describe(`navegador em ${uiLanguage}`, () => {
    test.use({ uiLanguage });

    test('traduz o popup e respeita o tamanho máximo do Chrome', async ({ openPopup }) => {
      const popup = await openPopup();
      await expect(popup.locator('html')).toHaveAttribute('lang', lang);
      await expect(popup.getByRole('heading', { name: heading, exact: true })).toBeVisible();

      const overflow = await popup.locator('main *').evaluateAll((els) =>
        els
          .filter((el) => el.childElementCount === 0 && getComputedStyle(el).display !== 'inline')
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.outerHTML),
      );
      expect(overflow).toEqual([]);
      const box = await popup.locator('body').boundingBox();
      expect(box?.width).toBeLessThanOrEqual(800);
      expect(box?.height).toBeLessThanOrEqual(600);
    });
  });
}

test('mostra o atalho registrado no Chrome', async ({ openPopup }) => {
  const popup = await openPopup();
  await expect(popup.locator('kbd')).toHaveText('Alt+Shift+K');
});
