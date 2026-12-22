import { describe, expect, it } from 'vitest';
import { toChromeVersion } from '../src/version.ts';

describe('toChromeVersion', () => {
  it('mantém uma versão estável', () => {
    expect(toChromeVersion('1.2.3')).toEqual({ version: '1.2.3' });
  });

  it.each(['1.2.0-beta.1', '1.2.0+build.5', '1.2.0-rc.1+build.5'])(
    'preserva %s em version_name',
    (semver) => {
      expect(toChromeVersion(semver)).toEqual({ version: '1.2.0', version_name: semver });
    },
  );

  it.each(['1.2', 'v1.2.3', '01.2.3', '1.2.3-', '1.2.3-01', '1.2.3.4', '0.0.0', '1.65536.0'])(
    'rejeita %s',
    (semver) => {
      expect(() => toChromeVersion(semver)).toThrow();
    },
  );
});
