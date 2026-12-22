import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { zipSync } from 'fflate';

const root = join(import.meta.dirname, '..');
const dist = join(root, 'dist');
const { name, version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

const files = {};
for (const entry of readdirSync(dist, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile()) continue;
  const path = join(entry.parentPath, entry.name);
  files[relative(dist, path).split(sep).join('/')] = readFileSync(path);
}

const output = join(root, 'releases', `${name}-${version}.zip`);
mkdirSync(join(root, 'releases'), { recursive: true });
writeFileSync(output, zipSync(files));
console.log(`Package created: ${relative(root, output)}`);
