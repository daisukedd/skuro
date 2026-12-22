import { seedFromRgb, type Seed } from '../shared/aura.ts';
import type { SeedMessage } from '../shared/messages.ts';
import { parseColor } from './color.ts';
import { sendMessage } from './messaging.ts';

// Guardada no próprio site, e não na extensão, para não criar uma lista de sites visitados.
const CACHE_KEY = '__skuro__seed';
const CACHED_ICON_DELAY = 1000;

const isTopFrame = window === window.top;

function readCache(): Seed | null {
  try {
    const value = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null') as Partial<Seed> | null;
    const { l, c, h } = value ?? {};
    // O site também pode escrever aqui, então só números são aceitos.
    return Number.isFinite(l) && Number.isFinite(c) && Number.isFinite(h)
      ? ({ l, c, h } as Seed)
      : null;
  } catch {
    return null;
  }
}

function writeCache(seed: Seed | null): void {
  try {
    if (seed) localStorage.setItem(CACHE_KEY, JSON.stringify(seed));
    else localStorage.removeItem(CACHE_KEY);
  } catch {
    // Armazenamento bloqueado: a cor será detectada de novo na próxima visita.
  }
}

function getMetaSeed(): Seed | null {
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    if (meta.media && !matchMedia(meta.media).matches) continue;
    if (!CSS.supports('color', meta.content)) continue;
    const { r, g, b } = parseColor(meta.content);
    const seed = seedFromRgb(r, g, b);
    if (seed) return seed;
  }
  return null;
}

function getIconUrl(): string {
  const icon = document.querySelector<HTMLLinkElement>('link[rel~="icon"]');
  return icon?.href ?? new URL('/favicon.ico', location.href).href;
}

function whenReady(callback: () => void): void {
  if (document.readyState !== 'loading') callback();
  else document.addEventListener('DOMContentLoaded', callback, { once: true });
}

function whenLoaded(callback: () => void): void {
  if (document.readyState === 'complete') callback();
  else window.addEventListener('load', callback, { once: true });
}

/**
 * Acompanha a cor da marca do site: `theme-color` ou, na falta dela, o ícone. Os iframes recebem a
 * cor da página principal, para que a aba inteira tenha o mesmo tema.
 */
export function watchSiteColor(onChange: (seed: Seed | null) => void): Seed | null {
  let current: Seed | null = null;
  const update = (seed: Seed | null) => {
    if (JSON.stringify(seed) === JSON.stringify(current)) return;
    current = seed;
    onChange(seed);
  };

  if (!isTopFrame) {
    chrome.runtime.onMessage.addListener((message: SeedMessage) => {
      if (message.type === 'skuro:seed') update(message.seed);
    });
    void sendMessage<Seed | null>({ type: 'skuro:get-seed' }).then(update);
    return null;
  }

  current = readCache();
  const findIconSeed = (iconUrl?: string) =>
    sendMessage<Seed | null>({ type: 'skuro:find-icon-seed', iconUrl });
  const save = (seed: Seed | null) => {
    // Só compartilha depois de guardar: um iframe que perguntar neste meio-tempo já recebe a cor.
    update(seed);
    writeCache(seed);
    void sendMessage({ type: 'skuro:seed', seed });
  };
  whenReady(() => {
    const metaSeed = getMetaSeed();
    if (metaSeed) {
      save(metaSeed);
      return;
    }
    void findIconSeed(getIconUrl()).then((seed) => {
      if (seed) {
        save(seed);
        return;
      }
      whenLoaded(() => {
        // O Chrome guarda o ícone pouco depois do carregamento.
        setTimeout(() => void findIconSeed().then(save), CACHED_ICON_DELAY);
      });
    });
  });
  return current;
}
