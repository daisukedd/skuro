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
 * Converte SemVer para os campos de versão do manifest.
 *
 * O Chrome só aceita inteiros (0 a 65535) em `version`, então pré-release e
 * build metadata (`1.2.0-beta.1`) vão para `version_name`, que é só exibição.
 */
export function toChromeVersion(semver: string): ChromeVersion {
  const match = SEMVER.exec(semver);
  if (!match) {
    throw new Error(`Versão SemVer inválida: "${semver}"`);
  }

  const parts = match.slice(1, 4).map(Number);
  if (parts.some((part) => part > CHROME_MAX)) {
    throw new Error(`O Chrome aceita no máximo ${CHROME_MAX} por número: "${semver}"`);
  }
  if (parts.every((part) => part === 0)) {
    throw new Error('O Chrome não aceita a versão 0.0.0');
  }

  const version = parts.join('.');
  return version === semver ? { version } : { version, version_name: semver };
}
