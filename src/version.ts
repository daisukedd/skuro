export interface ChromeVersion {
  version: string;
  version_name?: string;
}

const NUMBER = '(0|[1-9]\\d*)';
const PRERELEASE_ID = '(?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*)';
const SEMVER = new RegExp(
  `^${NUMBER}\\.${NUMBER}\\.${NUMBER}` +
    `(-${PRERELEASE_ID}(?:\\.${PRERELEASE_ID})*)?` +
    `(\\+[0-9a-zA-Z-]+(?:\\.[0-9a-zA-Z-]+)*)?$`,
);
const CHROME_MAX = 65535;

/**
 * Converts SemVer into the manifest's version fields.
 *
 * Chrome only accepts integers (0 to 65535) in `version`, so pre-release and build metadata
 * (`1.2.0-beta.1`) go into `version_name`, which is display only.
 */
export function toChromeVersion(semver: string): ChromeVersion {
  const match = SEMVER.exec(semver);
  if (!match) {
    throw new Error(`Invalid SemVer version: "${semver}"`);
  }

  const parts = match.slice(1, 4).map(Number);
  if (parts.some((part) => part > CHROME_MAX)) {
    throw new Error(`Chrome accepts at most ${CHROME_MAX} per number: "${semver}"`);
  }
  if (parts.every((part) => part === 0)) {
    throw new Error('Chrome does not accept version 0.0.0');
  }

  const version = parts.join('.');
  return version === semver ? { version } : { version, version_name: semver };
}
