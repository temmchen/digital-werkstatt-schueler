// Writes shared/catalog.json: the list of exercises and example circuits for the web
// version (a web server cannot list folders). node web/tools/catalog.mjs
// web/test/catalog.test.mjs fails if the file is out of date.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

export function buildCatalog() {
  const dir = (name) => readdirSync(join(root, 'shared', name)).filter((f) => f.endsWith('.json')).sort();
  const key = (id) => id.split('.').map(Number).reduce((a, b) => a * 100 + b);
  const exercises = dir('exercises').map((file) => {
    const d = JSON.parse(readFileSync(join(root, 'shared', 'exercises', file), 'utf8'));
    return { id: d.id, level: d.level, type: d.type, title: d.title, file };
  }).sort((a, b) => key(a.id) - key(b.id));
  const examples = dir('examples').map((file) => {
    const d = JSON.parse(readFileSync(join(root, 'shared', 'examples', file), 'utf8'));
    return { file, title: d.title ?? { de: file, fr: file } };
  });
  const languages = dir('i18n').map((f) => f.replace('.json', ''));
  return JSON.stringify({ exercises, examples, languages }, null, 2) + '\n';
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(join(root, 'shared', 'catalog.json'), buildCatalog());
  console.log('shared/catalog.json written');
}
