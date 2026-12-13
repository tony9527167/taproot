// Usage: node scripts/sync-currency-catalog.mjs /path/to/iso4217.swift
import { readFileSync, writeFileSync } from 'node:fs';

const sourcePath = process.argv[2];
if (!sourcePath) throw new Error('Provide the Iso3166 iso4217.swift source path.');
const source = readFileSync(sourcePath, 'utf8');
const model = readFileSync(new URL('../src/models/assetCurrency.ts', import.meta.url), 'utf8');
const codes = [...model.matchAll(/export const AssetCurrency\w+ = '([A-Z]+)'/g)].map((match) => match[1]);
const catalog = {};
for (const code of codes) {
  const block = source.match(new RegExp(`public let ${code} = Entity4217\\(([\\s\\S]*?)^\\)`, 'm'))?.[1];
  if (!block) throw new Error(`Missing currency: ${code}`);
  const field = (name) => JSON.parse(block.match(new RegExp(`\\b${name}: ("(?:[^"\\\\]|\\\\.)*")`))?.[1] ?? 'null');
  const scale = Number(block.match(/minorUnit: (\d+)/)?.[1]);
  if (!Number.isInteger(scale) || scale < 0 || scale > 9) throw new Error(`Invalid precision: ${code}`);
  catalog[code] = { scale, names: [field('currency'), field('currencyInCN'), field('currencyInNative')].filter(Boolean) };
}
writeFileSync(
  new URL('../src/models/currencyCatalog.ts', import.meta.url),
  `// Generated from the Iso3166 iso4217.swift catalog.\n// Refresh with scripts/sync-currency-catalog.mjs, then format with Prettier.\n// cspell:disable\nimport type { BuiltinAssetCurrency } from './assetCurrency';\n\nexport const currencyCatalog = ${JSON.stringify(catalog, null, 2)} as const satisfies Record<BuiltinAssetCurrency, { scale: number; names: readonly string[] }>;\n`
);
