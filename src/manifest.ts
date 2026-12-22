import { toChromeVersion } from './version.ts';

const MATCHES = {
  matches: ['<all_urls>'],
  run_at: 'document_start',
  all_frames: true,
  match_origin_as_fallback: true,
} as const;

/** Gera o manifest.json; a versão vem sempre do package.json. */
export function createManifest(version: string) {
  return {
    manifest_version: 3,
    name: 'Skuro',
    description: 'Modo escuro para qualquer site, preservando as cores e o layout das páginas.',
    ...toChromeVersion(version),
    minimum_chrome_version: '119',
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
    background: { service_worker: 'background.js', type: 'module' },
    content_scripts: [
      { ...MATCHES, matches: [...MATCHES.matches], js: ['page.js'], world: 'MAIN' },
      { ...MATCHES, matches: [...MATCHES.matches], js: ['content.js'] },
    ],
    // storage: preferências; scripting: aplicar o tema às abas abertas na instalação.
    permissions: ['storage', 'scripting'],
    // Necessário para ler folhas de estilo hospedadas em outros domínios (CDNs).
    host_permissions: ['<all_urls>'],
    commands: {
      toggle: {
        suggested_key: { default: 'Alt+Shift+D' },
        description: 'Ligar ou desligar o modo escuro',
      },
    },
  } satisfies chrome.runtime.ManifestV3 & Record<string, unknown>;
}
