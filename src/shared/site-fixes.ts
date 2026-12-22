import type { DynamicThemeFix } from 'darkreader';
import { matchesPattern, patternBucket, urlBuckets } from './url-pattern.ts';

type FixFields = Pick<
  DynamicThemeFix,
  'css' | 'invert' | 'ignoreInlineStyle' | 'ignoreImageAnalysis' | 'ignoreCSSUrl'
>;

export interface SiteEntry extends Partial<FixFields> {
  url: string[];
  /** The site is already dark. */
  dark?: true;
}

export type SiteIndex = Record<string, SiteEntry[]>;

const FIELDS: Record<string, keyof FixFields> = {
  CSS: 'css',
  INVERT: 'invert',
  'IGNORE INLINE STYLE': 'ignoreInlineStyle',
  'IGNORE IMAGE ANALYSIS': 'ignoreImageAnalysis',
  'IGNORE CSS URL': 'ignoreCSSUrl',
};

const STORAGE_PREFIX = 'fixes:';

function lines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
}

export function parseFixes(config: string): SiteEntry[] {
  return config
    .replace(/\r/g, '')
    .split(/^\s*={2,}\s*$/m)
    .filter((block) => block.trim())
    .map((block) => {
      const [urls = '', ...sections] = block.split(/^\s*([A-Z]+(?: [A-Z]+)*)\s*$/m);
      const entry: SiteEntry = { url: lines(urls) };
      for (let i = 0; i < sections.length; i += 2) {
        const command = sections[i] ?? '';
        const value = sections[i + 1] ?? '';
        const field = FIELDS[command];
        if (!field) throw new Error(`Unknown command in site fixes: "${command}"`);
        if (field === 'css') entry.css = value.trim();
        else entry[field] = lines(value);
      }
      return entry;
    });
}

export function parseDarkSites(config: string): SiteEntry[] {
  return lines(config)
    .filter((line) => !line.startsWith('#'))
    .map((url) => ({ url: [url], dark: true }));
}

export function indexEntries(entries: SiteEntry[]): SiteIndex {
  const index: SiteIndex = {};
  for (const entry of entries) {
    for (const bucket of new Set(entry.url.map(patternBucket))) {
      const url = entry.url.filter((pattern) => patternBucket(pattern) === bucket);
      (index[bucket] ??= []).push({ ...entry, url });
    }
  }
  return index;
}

export function toStorage(index: SiteIndex): Record<string, SiteEntry[]> {
  return Object.fromEntries(
    Object.entries(index).map(([bucket, entries]) => [STORAGE_PREFIX + bucket, entries]),
  );
}

export function isFixesKey(key: string): boolean {
  return key.startsWith(STORAGE_PREFIX);
}

export function fixesKeysFor(href: string): string[] {
  return urlBuckets(href).map((bucket) => STORAGE_PREFIX + bucket);
}

export interface PageFixes {
  isDarkSite: boolean;
  fixes: FixFields;
}

/** Merges the generic fixes with the ones specific to the URL. */
export function resolveFixes(href: string, stored: Record<string, unknown>): PageFixes {
  const matching = fixesKeysFor(href)
    .flatMap((key) => (stored[key] as SiteEntry[] | undefined) ?? [])
    .filter((entry) => entry.url.some((pattern) => matchesPattern(href, pattern)));

  const list = (field: Exclude<keyof FixFields, 'css'>) =>
    matching.flatMap((entry) => entry[field] ?? []);

  return {
    isDarkSite: matching.some((entry) => entry.dark),
    fixes: {
      css: matching.flatMap((entry) => entry.css ?? []).join('\n'),
      invert: list('invert'),
      ignoreInlineStyle: list('ignoreInlineStyle'),
      ignoreImageAnalysis: list('ignoreImageAnalysis'),
      ignoreCSSUrl: list('ignoreCSSUrl'),
    },
  };
}
