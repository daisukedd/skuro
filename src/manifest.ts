import { toChromeVersion } from './version.ts';

/** Gera o manifest.json; a versão vem sempre do package.json. */
export function createManifest(version: string): chrome.runtime.ManifestV3 {
  return {
    manifest_version: 3,
    name: 'Hello Extensions',
    description: 'Base Level Extension',
    ...toChromeVersion(version),
    icons: {
      16: 'icons/icon-16.png',
      48: 'icons/icon-48.png',
      128: 'icons/icon-128.png',
    },
    action: {
      default_popup: 'popup/index.html',
      default_icon: {
        16: 'icons/icon-16.png',
        48: 'icons/icon-48.png',
      },
    },
  };
}
