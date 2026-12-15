import { format } from 'prettier';
import { readFile, writeFile } from 'node:fs/promises';

// Source: Taproot iOS Taproot/Resources/Data/institutions.json.
// Update scripts/data/institutions.json from that source, then run:
// node scripts/sync-institution-catalog.mjs
const records = JSON.parse(await readFile(new URL('./data/institutions.json', import.meta.url), 'utf8'));
const seen = new Set();
const institutions = records.filter((item) => {
  if (!item.id || item.id.startsWith('_COMMENT') || !item.regionCode || !item.displayName) return false;
  const key = `${item.regionCode}:${item.id}`.toUpperCase();
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
});
await writeFile(
  new URL('../src/models/institutionCatalog.ts', import.meta.url),
  await format(
    '// cspell:disable\n// Generated from scripts/data/institutions.json (Taproot iOS).\n' +
      '// Regenerate: node scripts/sync-institution-catalog.mjs\n' +
      "import type { Institution } from './institution';\n\n" +
      `export const institutionCatalog = ${JSON.stringify(institutions, null, 2)} as const satisfies readonly Institution[];\n`,
    { parser: 'typescript', singleQuote: true, printWidth: 160 }
  )
);
