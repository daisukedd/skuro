import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createManifest } from '../src/manifest.ts';

describe('createManifest', () => {
  const manifest = createManifest('1.2.3');

  it('uses Manifest V3 and the given version', () => {
    expect(manifest).toMatchObject({ manifest_version: 3, version: '1.2.3' });
  });

  it('references files that exist', () => {
    expect(existsSync(`src/${manifest.action.default_popup}`)).toBe(true);
    for (const icon of Object.values(manifest.icons)) {
      expect(existsSync(`public/${icon}`), icon).toBe(true);
    }
  });
});
