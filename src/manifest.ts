import { toChromeVersion } from './version.ts';

const MATCHES = {
  matches: ['<all_urls>'],
  run_at: 'document_start',
  all_frames: true,
  match_origin_as_fallback: true,
} as const;

/** Builds manifest.json; the version always comes from package.json. */
export function createManifest(version: string) {
  return {
    manifest_version: 3,
    name: 'Skuro',
    description: '__MSG_extDescription__',
    default_locale: 'en',
    ...toChromeVersion(version),
    minimum_chrome_version: '119',
    icons: {
      16: 'icons/icon-16.png',
      32: 'icons/icon-32.png',
      48: 'icons/icon-48.png',
      128: 'icons/icon-128.png',
    },
    action: {
      default_popup: 'popup/index.html',
      default_icon: {
        16: 'icons/icon-16.png',
        32: 'icons/icon-32.png',
      },
    },
    background: { service_worker: 'background.js', type: 'module' },
    content_scripts: [
      { ...MATCHES, matches: [...MATCHES.matches], js: ['page.js'], world: 'MAIN' },
      { ...MATCHES, matches: [...MATCHES.matches], js: ['content.js'] },
    ],
    // storage: preferences; scripting: apply the theme to open tabs on install;
    // favicon: find out the brand color of each site.
    permissions: ['storage', 'scripting', 'favicon'],
    // Needed to read style sheets hosted on other domains (CDNs).
    host_permissions: ['<all_urls>'],
    commands: {
      toggle: {
        suggested_key: { default: 'Alt+Shift+K' },
        description: '__MSG_commandToggle__',
      },
    },
  } satisfies chrome.runtime.ManifestV3 & Record<string, unknown>;
}
