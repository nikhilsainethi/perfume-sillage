// ============================================================
// SILLAGE — catalog integrity check
// Fails (exit 1) if any note id is unknown, any dupe link is
// invalid, or any perfume id is duplicated.
//
// Run: node scripts/validate-catalog.mjs
// (Node >=23.6 strips TS types; the data files only use
//  type-only imports, which are elided, so this just works.)
// ============================================================

import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, '..');

const { NOTES } = await import(join(root, 'src/data/notes.ts'));
const { RAW: CURATED } = await import(join(root, 'src/data/catalogData.ts'));
const { IMPORTED } = await import(join(root, 'src/data/catalogImported.ts'));
const { PRODUCT_IMAGES, BOTTLE_LINKS } = await import(join(root, 'src/data/productImages.ts'));
const { STUDIO_CREDITS } = await import(join(root, 'src/data/photoCredits.ts'));
const { IMPORT_FIXES, MERGED_INTO, corrected } = await import(join(root, 'src/data/importFixes.ts'));
const RAW = [...CURATED, ...corrected(IMPORTED)];

const errors = [];
const warnings = [];

const ids = new Set();
const originalIds = new Set(RAW.filter((p) => p.type === 'original').map((p) => p.id));

for (const p of RAW) {
  // duplicate ids
  if (ids.has(p.id)) errors.push(`Duplicate perfume id: ${p.id}`);
  ids.add(p.id);

  // note ids exist
  for (const layer of ['top', 'heart', 'base']) {
    const list = p[layer] ?? [];
    const seen = new Set();
    for (const noteId of list) {
      if (!NOTES[noteId]) errors.push(`[${p.id}] unknown note id in ${layer}: "${noteId}"`);
      if (seen.has(noteId)) warnings.push(`[${p.id}] duplicate note "${noteId}" within ${layer}`);
      seen.add(noteId);
    }
  }
  if ((p.top?.length ?? 0) === 0) warnings.push(`[${p.id}] empty top notes`);
  if ((p.heart?.length ?? 0) === 0) warnings.push(`[${p.id}] empty heart notes`);
  if ((p.base?.length ?? 0) === 0) warnings.push(`[${p.id}] empty base notes`);

  // performance sanity
  if (!Array.isArray(p.perf) || p.perf.length !== 3 || p.perf.some((n) => n < 0 || n > 10)) {
    errors.push(`[${p.id}] perf must be 3 numbers in 0..10`);
  }

  // clone links
  if (p.type === 'clone') {
    if (!p.inspiredBy) errors.push(`[${p.id}] clone is missing inspiredBy`);
    else if (!originalIds.has(p.inspiredBy))
      errors.push(`[${p.id}] inspiredBy "${p.inspiredBy}" is not a known original id`);
  }
  if (p.type === 'original' && p.inspiredBy) {
    warnings.push(`[${p.id}] original should not have inspiredBy`);
  }
}

// Keep public images, database references and credits in lockstep. Only the
// first and fifth quoted columns of the provenance CSV are needed here.
const bottles = join(root, 'public/bottles');
const catalog = join(bottles, 'catalog');
const records = new Map(readFileSync(join(catalog, 'sources.csv'), 'utf8').trim().split(/\r?\n/).slice(1)
  .map((line) => {
    const fields = line.slice(1, -1).split('","');
    return [fields[0], fields[4]];
  }));
const files = new Set(readdirSync(catalog).filter((file) => /\.(jpg|png)$/.test(file)));
for (const [id, file] of Object.entries(PRODUCT_IMAGES)) {
  if (!ids.has(id) || STUDIO_CREDITS[id]) errors.push(`[${id}] unknown or duplicate bottle`);
  if (!files.delete(file)) errors.push(`[${id}] missing or reused file ${file}`);
  if (!/^[0-9]+\.(jpg|png)$/.test(file) || records.get(id) !== file.split('.')[0])
    errors.push(`[${id}] incorrect image source record`);
  records.delete(id);
}
if (files.size || records.size) errors.push('Unreferenced product artwork or image credits');
if (!existsSync(join(catalog, 'NOTICE.txt'))) errors.push('Missing dataset notice');
for (const id of Object.keys(STUDIO_CREDITS)) {
  if (!ids.has(id)) errors.push(`[${id}] unused photograph credit`);
  for (const size of ['', '-s']) {
    if (!existsSync(join(bottles, 'photo', id + size + '.webp'))) errors.push(`[${id}] missing photograph`);
  }
}
for (const [id, link] of Object.entries(BOTTLE_LINKS)) {
  if (!ids.has(id) || PRODUCT_IMAGES[id] || STUDIO_CREDITS[id] || !link.startsWith('https://'))
    errors.push(`[${id}] invalid external bottle reference`);
}

// corrections must point at real entries, and a merged entry at one that is still listed
const importedIds = new Set(IMPORTED.map((p) => p.id));
for (const id of [...Object.keys(IMPORT_FIXES), ...Object.keys(MERGED_INTO)])
  if (!importedIds.has(id)) errors.push('correction references unknown import: ' + id);
for (const [from, to] of Object.entries(MERGED_INTO))
  if (!ids.has(to)) errors.push(`[${from}] merged into "${to}", which is not listed`);

// names: nothing cut off the front, and no scent listed twice
const named = new Map();
for (const p of RAW) {
  if (!/^[\p{Lu}\d]/u.test(p.name)) errors.push(`[${p.id}] name looks cut off: "${p.name}"`);
  const key = `${p.brand}|${p.name}`.toLowerCase();
  if (named.has(key)) errors.push(`[${p.id}] same house and name as ${named.get(key)}`);
  named.set(key, p.id);
}

const originals = RAW.filter((p) => p.type === 'original').length;
const clones = RAW.filter((p) => p.type === 'clone').length;

// note usage coverage
const usedNotes = new Set();
for (const p of RAW) for (const l of ['top', 'heart', 'base']) for (const id of p[l] ?? []) usedNotes.add(id);
const unusedNotes = Object.keys(NOTES).filter((id) => !usedNotes.has(id));

// credit ids must resolve (typo guard)
for (const cid of Object.keys((await import(join(root, 'src/data/perfumerCredits.ts'))).PERFUMER_CREDITS)) {
  if (!ids.has(cid)) errors.push('perfumer credit references unknown id: ' + cid);
}

console.log(`Catalog: ${RAW.length} scents (${originals} originals, ${clones} dupes)`);
console.log(`Bottles: ${Object.keys(PRODUCT_IMAGES).length} product images, ${Object.keys(STUDIO_CREDITS).length} individual photos, ${Object.keys(BOTTLE_LINKS).length} external links`);
console.log(`Notes: ${Object.keys(NOTES).length} defined, ${usedNotes.size} used, ${unusedNotes.length} unused`);

if (warnings.length) {
  console.log(`\n⚠️  ${warnings.length} warning(s):`);
  for (const w of warnings) console.log('  - ' + w);
}

if (errors.length) {
  console.error(`\n❌ ${errors.length} error(s):`);
  for (const e of errors) console.error('  - ' + e);
  process.exit(1);
}

console.log('\n✅ Catalog valid — all note ids and dupe links resolve.');
