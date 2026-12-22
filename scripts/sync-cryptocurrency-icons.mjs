// cspell:ignore Cryptofonts
// Usage: node scripts/sync-cryptocurrency-icons.mjs
// Refresh the icons in public/crypto-icons/ from Cryptofonts/cryptoicons.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const sourceUrl = 'https://raw.githubusercontent.com/Cryptofonts/cryptoicons/master/assets';
const catalog = JSON.parse(await readFile(new URL('../metadata/cryptocurrencies.json', import.meta.url), 'utf8'));
if (!Array.isArray(catalog)) {
  throw new Error('Expected cryptocurrency catalog list.');
}
const codes = catalog.map((entry) => entry?.code);
if (codes.length === 0 || codes.some((code) => typeof code !== 'string' || !/^[A-Z0-9]{1,10}$/.test(code))) {
  throw new Error('Invalid or empty cryptocurrency catalog.');
}

const target = new URL('../public/crypto-icons/', import.meta.url);
await mkdir(target, { recursive: true });

for (const code of codes) {
  const file = `${code.toLowerCase()}.svg`;
  const response = await fetch(`${sourceUrl}/${file}`);
  if (!response.ok) throw new Error(`Missing icon ${file} (HTTP ${response.status}).`);
  await writeFile(new URL(file, target), await response.text());
  console.log(`Synced ${file}`);
}
