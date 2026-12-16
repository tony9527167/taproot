// cspell:ignore Cryptofonts
// Usage: node scripts/sync-crypto-icons.mjs
// Refresh the icons in public/crypto-icons/ from Cryptofonts/cryptoicons.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

const sourceUrl = 'https://raw.githubusercontent.com/Cryptofonts/cryptoicons/master/assets';
const catalog = await readFile(new URL('../src/models/cryptoCatalog.ts', import.meta.url), 'utf8');
const codes = [...catalog.matchAll(/^  ([A-Z0-9]+): \{/gm)].map((match) => match[1]);
if (codes.length === 0) throw new Error('No cryptocurrency codes found in cryptoCatalog.ts.');

const target = new URL('../public/crypto-icons/', import.meta.url);
await mkdir(target, { recursive: true });

for (const code of codes) {
  const file = `${code.toLowerCase()}.svg`;
  const response = await fetch(`${sourceUrl}/${file}`);
  if (!response.ok) throw new Error(`Missing icon ${file} (HTTP ${response.status}).`);
  await writeFile(new URL(file, target), await response.text());
  console.log(`Synced ${file}`);
}
