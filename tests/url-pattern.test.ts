import { describe, expect, it } from 'vitest';
import { matchesPattern, patternBucket, urlBuckets } from '../src/shared/url-pattern.ts';

describe('matchesPattern', () => {
  it.each([
    ['https://example.com/a', '*'],
    ['https://example.com/a', 'example.com'],
    ['https://www.example.com/', 'example.com'],
    ['https://a.b.example.com/', '*.example.com'],
    ['https://mail.google.com.br/', 'mail.google.*.*'],
    ['https://example.com/docs/x', 'example.com/docs'],
    ['https://example.com/u/docs', 'example.com/*/docs'],
    ['https://example.com/', '^example.com$'],
    ['http://localhost:3000/', 'localhost:3000'],
    ['https://foo12.net/', '/foo\\d+\\.net/'],
  ])('%s casa com %s', (url, pattern) => {
    expect(matchesPattern(url, pattern)).toBe(true);
  });

  it.each([
    ['https://notexample.com/', 'example.com'],
    ['https://docs.example.com/', 'example.com'],
    ['https://example.com.evil.net/', 'example.com'],
    ['https://example.com/other', 'example.com/docs'],
    ['https://example.com/a', '^example.com$'],
    ['http://example.com/', 'https://example.com'],
    ['http://localhost:4000/', 'localhost:3000'],
  ])('%s não casa com %s', (url, pattern) => {
    expect(matchesPattern(url, pattern)).toBe(false);
  });
});

it('a chave de índice de um padrão está entre as chaves da URL correspondente', () => {
  expect(patternBucket('mail.google.*')).toBe('google');
  expect(patternBucket('*')).toBe('*');
  expect(patternBucket('/regex/')).toBe('*');
  expect(urlBuckets('https://mail.google.com/')).toEqual(['*', 'mail', 'google', 'com']);
});
