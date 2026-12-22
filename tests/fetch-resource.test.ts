import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchResource, isAllowed } from '../src/background/fetch-resource.ts';

const PAGE = 'https://example.com';

describe('isAllowed', () => {
  it('permite recursos públicos e, a partir de páginas locais, recursos locais', () => {
    expect(isAllowed('https://cdn.example.net/a.css', PAGE)).toBe(true);
    expect(isAllowed('http://localhost:4000/a.css', 'http://localhost:3000')).toBe(true);
  });

  it.each([
    'http://localhost/a.css',
    'https://192.168.0.1/a.css',
    'https://[::1]/a.css',
    'https://router/a.css',
    'https://nas.local/a.css',
    'http://cdn.example.net/a.css',
    'file:///etc/passwd',
    'chrome-extension://abc/a.css',
  ])('impede que um site público busque %s', (url) => {
    expect(isAllowed(url, PAGE)).toBe(false);
  });
});

describe('fetchResource', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function stubResponse(contentType: string, url = 'https://cdn.example.net/a') {
    const response = new Response('abc', { headers: { 'Content-Type': contentType } });
    Object.defineProperty(response, 'url', { value: url });
    const fetch = vi.fn().mockResolvedValue(response);
    vi.stubGlobal('fetch', fetch);
    return fetch;
  }
  const request = (responseType: 'text' | 'data-url') =>
    ({ type: 'skuro:fetch', url: 'https://cdn.example.net/a', responseType }) as const;

  it('busca CSS sem enviar cookies', async () => {
    const fetch = stubResponse('text/css; charset=utf-8');
    await expect(fetchResource(request('text'), PAGE)).resolves.toBe('abc');
    expect(fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({ credentials: 'omit' }),
    );
  });

  it('converte imagens em data URL', async () => {
    stubResponse('image/png');
    await expect(fetchResource(request('data-url'), PAGE)).resolves.toBe(
      'data:image/png;base64,YWJj',
    );
  });

  it('recusa outros tipos e redirecionamentos para a rede local', async () => {
    stubResponse('application/json');
    await expect(fetchResource(request('text'), PAGE)).rejects.toThrow('Tipo inesperado');
    stubResponse('text/css', 'https://10.0.0.1/a.css');
    await expect(fetchResource(request('text'), PAGE)).rejects.toThrow('Redirecionamento');
  });
});
