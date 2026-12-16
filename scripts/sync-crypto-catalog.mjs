import { readFile, writeFile } from 'node:fs/promises';
import { format } from 'prettier';

// Source of truth: scripts/data/crypto-catalog.json.
// Edit that file, then run node scripts/sync-crypto-catalog.mjs.
const MAX_MINOR_UNIT = 18;

const raw = JSON.parse(await readFile(new URL('./data/crypto-catalog.json', import.meta.url), 'utf8'));
if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
  throw new Error('Expected cryptocurrency catalog object.');
}

const catalog = {};
for (const [code, item] of Object.entries(raw)) {
  if (!/^[A-Z0-9]{1,10}$/.test(code)) {
    throw new Error(`Invalid cryptocurrency code: ${code}`);
  }
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    throw new Error(`Invalid cryptocurrency entry: ${code}`);
  }

  const { name, chineseName, nativeName, minorUnit, rate } = item;
  if (typeof name !== 'string' || !name.trim() || typeof chineseName !== 'string' || typeof nativeName !== 'string' || !nativeName.trim()) {
    throw new Error(`Invalid cryptocurrency metadata: ${code}`);
  }
  if (!Number.isInteger(minorUnit) || minorUnit < 0 || minorUnit > MAX_MINOR_UNIT) {
    throw new Error(`Invalid cryptocurrency precision: ${code}`);
  }
  if (typeof rate !== 'string' || !/^\d+(?:\.\d+)?$/.test(rate) || !/[1-9]/.test(rate)) {
    throw new Error(`Invalid cryptocurrency rate: ${code}`);
  }

  catalog[code] = { name, chineseName, nativeName, minorUnit, rate };
}

if (Object.keys(catalog).length === 0) {
  throw new Error('Unexpected cryptocurrency catalog size.');
}

await writeFile(
  new URL('../src/models/cryptoCatalog.ts', import.meta.url),
  await format(
    '// cspell:disable\n// Generated from scripts/data/crypto-catalog.json.\n// Regenerate: node scripts/sync-crypto-catalog.mjs\n' +
      `export const cryptoCatalog = ${JSON.stringify(catalog)} as const;\nexport type BuiltinCryptocurrency = keyof typeof cryptoCatalog;\n`,
    { parser: 'typescript', singleQuote: true, printWidth: 160 }
  )
);
