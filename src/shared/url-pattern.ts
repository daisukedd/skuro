/**
 * URL patterns in the format used by the Dark Reader lists:
 * `google.com`, `*.google.com`, `mail.google.*`, `site.com/path`, `^exact.com$` and `/regex/`.
 */

function isRegExp(pattern: string): boolean {
  return pattern.length > 2 && pattern.startsWith('/') && pattern.endsWith('/');
}

function splitPath(path: string): string[] {
  const parts = path.split('/');
  if (!parts.at(-1)) parts.pop();
  return parts;
}

function parsePattern(pattern: string) {
  const [, start, protocol, host = '', port, path = '', end] =
    /^(\^?)(?:([a-z*-]+:)\/\/)?([^/:$]*)(?::([^/$]*))?(?:\/(.*?))?(\$?)$/.exec(pattern) ?? [];
  return {
    exactStart: Boolean(start),
    exactEnd: Boolean(end),
    protocol,
    port,
    host: host.split('.').reverse(),
    path: splitPath(path),
  };
}

function partsMatch(pattern: string[], actual: string[]): boolean {
  return pattern.every((part, i) => part === '*' || part === actual[i]);
}

export function matchesPattern(href: string, pattern: string): boolean {
  if (isRegExp(pattern)) return new RegExp(pattern.slice(1, -1)).test(href);

  const url = new URL(href);
  const host = url.hostname.split('.').reverse();
  const path = splitPath(url.pathname.slice(1));
  const p = parsePattern(pattern);

  if (p.host.length > host.length || p.path.length > path.length) return false;
  if (p.exactStart && p.host.length !== host.length) return false;
  if (p.exactEnd && p.path.length !== path.length) return false;
  if (p.port !== undefined && p.port !== '*' && p.port !== url.port) return false;
  if (p.protocol && p.protocol !== url.protocol) return false;

  // Subdomains only match with an explicit wildcard; `www` is equivalent to the root.
  const extra = host.length - p.host.length;
  if (p.host.length >= 2 && p.host.at(-1) !== '*') {
    if (extra > 1 || (extra === 1 && host.at(-1) !== 'www')) return false;
  }
  return partsMatch(p.host, host) && partsMatch(p.path, path);
}

/**
 * Index key of a pattern: its longest literal host label. Every URL that matches the pattern
 * contains that label, so looking up the URL's own labels is enough.
 */
export function patternBucket(pattern: string): string {
  if (isRegExp(pattern)) return '*';
  const labels = parsePattern(pattern).host.filter((label) => label && label !== '*');
  return labels.reduce((longest, l) => (l.length > longest.length ? l : longest), '') || '*';
}

export function urlBuckets(href: string): string[] {
  return ['*', ...new Set(new URL(href).hostname.split('.').filter(Boolean))];
}
