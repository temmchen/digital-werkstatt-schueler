import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCatalog } from '../tools/catalog.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

test('shared/catalog.json is up to date (node web/tools/catalog.mjs)', () => {
  assert.equal(readFileSync(join(root, 'shared', 'catalog.json'), 'utf8'), buildCatalog());
});

test('both language files have the same keys', () => {
  const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${p}${k}.`) : [`${p}${k}`])).sort();
  const de = JSON.parse(readFileSync(join(root, 'shared', 'i18n', 'de.json'), 'utf8'));
  const fr = JSON.parse(readFileSync(join(root, 'shared', 'i18n', 'fr.json'), 'utf8'));
  assert.deepEqual(keys(fr), keys(de));
});
