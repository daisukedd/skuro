import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  indexEntries,
  parseDarkSites,
  parseFixes,
  resolveFixes,
  toStorage,
} from '../src/shared/site-fixes.ts';

const CONFIG = `*

INVERT
.logo

CSS
a { color: red }

================================

example.com
example.org

CSS
b { color: blue }

IGNORE INLINE STYLE
.picker
.swatch
`;

describe('site fixes', () => {
  const stored = toStorage(indexEntries([...parseFixes(CONFIG), ...parseDarkSites('dark.dev\n')]));

  it('merges generic fixes with those of the site', () => {
    expect(resolveFixes('https://example.org/x', stored)).toEqual({
      isDarkSite: false,
      fixes: {
        css: 'a { color: red }\nb { color: blue }',
        invert: ['.logo'],
        ignoreInlineStyle: ['.picker', '.swatch'],
        ignoreImageAnalysis: [],
        ignoreCSSUrl: [],
      },
    });
  });

  it('uses only the generic ones elsewhere', () => {
    expect(resolveFixes('https://other.net/', stored).fixes.css).toBe('a { color: red }');
  });

  it('recognizes sites that are already dark', () => {
    expect(resolveFixes('https://dark.dev/', stored).isDarkSite).toBe(true);
  });

  it('parses the actual Dark Reader files', () => {
    const read = (name: string) => readFileSync(`vendor/darkreader/${name}`, 'utf8');
    const fixes = parseFixes(read('dynamic-theme-fixes.config'));
    expect(fixes.length).toBeGreaterThan(1000);
    expect(fixes[0]?.url).toEqual(['*']);
    expect(fixes.every(({ url }) => url.length > 0)).toBe(true);
    expect(parseDarkSites(read('dark-sites.config')).length).toBeGreaterThan(500);
  });
});
