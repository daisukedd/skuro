import type { FetchRequest } from '../shared/messages.ts';

const LOCAL_SUFFIXES = [
  'localhost',
  'local',
  'internal',
  'intranet',
  'lan',
  'home',
  'corp',
  'test',
];

function isLocalHost(hostname: string): boolean {
  const host = hostname.replace(/\.$/, '');
  const labels = host.split('.');
  const last = labels.at(-1) ?? '';
  return (
    labels.length === 1 ||
    host.startsWith('[') ||
    /^(0x[0-9a-f]+|\d+)$/i.test(last) ||
    LOCAL_SUFFIXES.includes(last)
  );
}

/**
 * Uma página controla quais URLs a extensão busca (via `<link>`). Sites públicos só podem
 * alcançar recursos https públicos, para não usarem a extensão como ponte à rede local.
 */
export function isAllowed(target: string, pageOrigin: string): boolean {
  const url = new URL(target);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
  if (!URL.canParse(pageOrigin)) return url.protocol === 'https:' && !isLocalHost(url.hostname);
  if (isLocalHost(url.hostname)) return isLocalHost(new URL(pageOrigin).hostname);
  return url.protocol === 'https:' || new URL(pageOrigin).protocol === 'http:';
}

async function toDataURL(response: Response): Promise<string> {
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return `data:${response.headers.get('Content-Type') ?? ''};base64,${btoa(binary)}`;
}

async function fetchAllowed(url: string, mimeType: string, pageOrigin: string): Promise<Response> {
  if (!isAllowed(url, pageOrigin)) throw new Error(`Recurso não permitido: ${url}`);

  const response = await fetch(url, { cache: 'force-cache', credentials: 'omit' });
  if (!response.ok) throw new Error(`HTTP ${response.status}: ${url}`);
  if (!isAllowed(response.url, pageOrigin)) {
    throw new Error(`Redirecionamento não permitido: ${url}`);
  }
  const contentType = response.headers.get('Content-Type') ?? '';
  if (!contentType.toLowerCase().startsWith(mimeType)) {
    throw new Error(`Tipo inesperado (${contentType}): ${url}`);
  }
  return response;
}

export async function fetchImage(url: string, pageOrigin: string): Promise<Blob> {
  return (await fetchAllowed(url, 'image/', pageOrigin)).blob();
}

/** Busca CSS e imagens de outra origem, sem cookies, para o cálculo das cores. */
export async function fetchResource(
  { url, responseType }: FetchRequest,
  pageOrigin: string,
): Promise<string> {
  return responseType === 'text'
    ? (await fetchAllowed(url, 'text/css', pageOrigin)).text()
    : toDataURL(await fetchAllowed(url, 'image/', pageOrigin));
}
