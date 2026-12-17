import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { format, resolveConfig } from 'prettier';

// Edit the versioned currency metadata, then run node scripts/sync-currency-catalog.mjs.
const MAX_CURRENCY_SCALE = 9;
const source = JSON.parse(await readFile(new URL('./data/currency-catalog.json', import.meta.url), 'utf8'));
const model = await readFile(new URL('../src/models/assetCurrency.ts', import.meta.url), 'utf8');
const codes = [...model.matchAll(/export const AssetCurrency\w+ = '([A-Z]+)'/g)].map((match) => match[1]);
if (!source || typeof source !== 'object' || Array.isArray(source)) {
  throw new Error('Expected currency catalog object.');
}
if (Object.keys(source).length !== codes.length) {
  throw new Error('Currency catalog must contain exactly the built-in currency codes.');
}
const catalog = {};
for (const code of codes) {
  const item = source[code];
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw new Error(`Missing currency metadata: ${code}`);
  }
  const { scale, names } = item;
  if (!Number.isInteger(scale) || scale < 0 || scale > MAX_CURRENCY_SCALE) {
    throw new Error(`Invalid currency precision: ${code}`);
  }
  if (!Array.isArray(names) || !names.length || names.some((name) => typeof name !== 'string' || !name.trim())) {
    throw new Error(`Invalid currency names: ${code}`);
  }
  catalog[code] = { scale, names };
}
const output = new URL('../src/models/currencyCatalog.ts', import.meta.url);
await writeFile(
  output,
  await format(
    '// cspell:disable\n// Generated from scripts/data/currency-catalog.json: decimal precision and searchable names.\n' +
      '// Regenerate: node scripts/sync-currency-catalog.mjs\n' +
      "import type { BuiltinAssetCurrency } from './assetCurrency';\n\n" +
      `export const currencyCatalog = ${JSON.stringify(catalog, null, 2)} as const satisfies Record<BuiltinAssetCurrency, { scale: number; names: readonly string[] }>;\n`,
    { ...(await resolveConfig(fileURLToPath(output))), parser: 'typescript' }
  )
);
