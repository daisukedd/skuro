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

/** Color of the icon declared by the page, available before it finishes loading. */
export async function getDeclaredIconSeed(url: string, pageOrigin: string): Promise<Seed | null> {
  return getImageSeed(await fetchImage(url, pageOrigin));
}

/**
 * Color of the icon Chrome stored after the page loaded. Covers formats we cannot decode here,
 * such as SVG.
 */
export async function getCachedIconSeed(pageUrl: string): Promise<Seed | null> {
  const url = new URL(chrome.runtime.getURL('/_favicon/'));
  url.searchParams.set('pageUrl', pageUrl);
  url.searchParams.set('size', String(ICON_SIZE));
  const response = await fetch(url);
  return response.ok ? getImageSeed(await response.blob()) : null;
}
