import type { StatusRequest, StatusResponse } from '../shared/messages.ts';
import {
  DEFAULT_SETTINGS,
  loadSettings,
  saveSettings,
  setSite,
  shouldDarken,
  type Settings,
} from '../shared/settings.ts';

const SLIDERS = ['brightness', 'contrast', 'sepia', 'grayscale'] as const;

function get<T extends HTMLElement = HTMLInputElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Elemento ausente: #${id}`);
  return element as T;
}

/** `null` em páginas onde extensões não rodam, como chrome:// e a Web Store. */
async function getStatus(): Promise<StatusResponse | null> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return null;
  const request: StatusRequest = { type: 'skuro:status' };
  try {
    const response: StatusResponse | undefined = await chrome.tabs.sendMessage(tab.id, request, {
      frameId: 0,
    });
    return response ?? null;
  } catch {
    return null;
  }
}

const status = await getStatus();
let settings = await loadSettings();

function siteStatus(): string {
  if (!status) return 'Indisponível nesta página';
  if (status.pageIsDark && !shouldDarken(settings, status.site, true)) {
    return 'Já é escuro: cores originais mantidas';
  }
  return '';
}

function render(): void {
  get('enabled').checked = settings.enabled;
  get<HTMLFieldSetElement>('options').disabled = !settings.enabled;
  get('detect').checked = settings.detectDarkPages;

  const siteToggle = get('site-enabled');
  siteToggle.disabled = !status;
  siteToggle.checked =
    status !== null && shouldDarken({ ...settings, enabled: true }, status.site, status.pageIsDark);
  get('site').textContent = status?.site || 'Este site';
  get('site-status').textContent = siteStatus();

  for (const id of SLIDERS) {
    get(id).value = String(settings[id]);
    const output = document.querySelector(`output[for="${id}"]`);
    if (output) output.textContent = `${settings[id]}%`;
  }
}

function update(next: Settings): void {
  settings = next;
  render();
  void saveSettings(next);
}

get('version').textContent = `v${
  chrome.runtime.getManifest().version_name ?? chrome.runtime.getManifest().version
}`;
get('enabled').addEventListener('change', ({ target }) => {
  update({ ...settings, enabled: (target as HTMLInputElement).checked });
});
get('detect').addEventListener('change', ({ target }) => {
  update({ ...settings, detectDarkPages: (target as HTMLInputElement).checked });
});
get('site-enabled').addEventListener('change', ({ target }) => {
  if (!status) return;
  update(setSite(settings, status.site, (target as HTMLInputElement).checked, status.pageIsDark));
});
for (const id of SLIDERS) {
  get(id).addEventListener('input', ({ target }) => {
    update({ ...settings, [id]: (target as HTMLInputElement).valueAsNumber });
  });
}
get('reset').addEventListener('click', () => {
  const { brightness, contrast, sepia, grayscale } = DEFAULT_SETTINGS;
  update({ ...settings, brightness, contrast, sepia, grayscale });
});

render();
