// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

beforeEach(() => {
  vi.resetModules();
  vi.spyOn(console, 'log').mockImplementation(() => undefined);
  document.body.innerHTML = '<p id="version"></p>';
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it.each([
  [{ version: '1.2.3' }, 'v1.2.3'],
  [{ version: '1.2.0', version_name: '1.2.0-beta.1' }, 'v1.2.0-beta.1'],
])('exibe a versão da extensão', async (manifest, expected) => {
  vi.stubGlobal('chrome', { runtime: { getManifest: () => manifest } });

  await import('../src/popup/popup');

  expect(document.querySelector('#version')?.textContent).toBe(expected);
});
