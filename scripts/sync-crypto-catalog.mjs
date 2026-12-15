import { readFile, writeFile } from 'node:fs/promises';
import { format } from 'prettier';

// Source: Taproot iOS Models/Entity4217+CustomCrypto.swift and ExchangeRates.swift.
// Refresh the source copies in scripts/data, then run node scripts/sync-crypto-catalog.mjs.
const source = await readFile(new URL('./data/Entity4217+CustomCrypto.swift', import.meta.url), 'utf8');
const rates = await readFile(new URL('./data/ExchangeRates.swift', import.meta.url), 'utf8');
const catalog = {};
for (const match of source.matchAll(
  /static let (\w+) = Entity4217\(\s*alphabeticCode: "([^"]+)",[\s\S]*?minorUnit: (\d+),\s*currency: "([^"]+)",[\s\S]*?currencyInCN: "([^"]*)",[\s\S]*?currencyInNative: "([^"]*)"\s*\)/g
)) {
  const [, , code, minorUnit, name, chineseName, nativeName] = match;
  const rate = rates.match(new RegExp(`Entity4217\\.${code}\\.alphabeticCode: Decimal\\(string: "([^"]+)"\\)`))?.[1];
  if (!rate) throw new Error(`Missing rate: ${code}`);
  catalog[code] = { name, chineseName, nativeName, minorUnit: Number(minorUnit), rate };
}
if (Object.keys(catalog).length !== 13) throw new Error('Unexpected cryptocurrency catalog size.');
await writeFile(
  new URL('../src/models/cryptoCatalog.ts', import.meta.url),
  await format(
    '// cspell:disable\n// Generated from Taproot iOS source copies in scripts/data.\n// Regenerate: node scripts/sync-crypto-catalog.mjs\n' +
      `export const cryptoCatalog = ${JSON.stringify(catalog)} as const;\nexport type BuiltinCryptocurrency = keyof typeof cryptoCatalog;\n`,
    { parser: 'typescript', singleQuote: true, printWidth: 160 }
  )
);
