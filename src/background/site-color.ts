import { seedFromPixels, type Seed } from '../shared/aura.ts';
import { fetchImage } from './fetch-resource.ts';

const ICON_SIZE = 32;

async function getImageSeed(blob: Blob): Promise<Seed | null> {
  const image = await createImageBitmap(blob);
  const context = new OffscreenCanvas(ICON_SIZE, ICON_SIZE).getContext('2d');
  if (!context) return null;
  context.drawImage(image, 0, 0, ICON_SIZE, ICON_SIZE);
  return seedFromPixels(context.getImageData(0, 0, ICON_SIZE, ICON_SIZE).data);
}

/** Cor do ícone declarado pela página, disponível antes de ela terminar de carregar. */
export async function getDeclaredIconSeed(url: string, pageOrigin: string): Promise<Seed | null> {
  return getImageSeed(await fetchImage(url, pageOrigin));
}

/**
 * Cor do ícone guardado pelo Chrome após o carregamento. Cobre os casos que não podemos decodificar
 * aqui, como SVG.
 */
export async function getCachedIconSeed(pageUrl: string): Promise<Seed | null> {
  const url = new URL(chrome.runtime.getURL('/_favicon/'));
  url.searchParams.set('pageUrl', pageUrl);
  url.searchParams.set('size', String(ICON_SIZE));
  const response = await fetch(url);
  return response.ok ? getImageSeed(await response.blob()) : null;
}
