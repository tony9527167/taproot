import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';

import { decodeVaultDocument } from './vaultCodec';

const sampleFiles = ['tw-public-official.json', 'hk-finance-professional.json', 'us-diversified-middle-class.json'] as const;

it.each(sampleFiles)('imports the %s sample with complete custom rates', (file) => {
  const json = readFileSync(new URL(`../../samples/${file}`, import.meta.url), 'utf8');
  const envelope = JSON.parse(json) as { payload: string };
  const document = decodeVaultDocument(envelope.payload);

  expect(document.assets.length).toBeGreaterThan(0);
  expect(document.snapshots).toHaveLength(120);
  expect(document.catalogs.exchangeRates).not.toHaveProperty('USD');
  expect(Object.keys(document.catalogs.exchangeRates ?? {})).toHaveLength(35);
});
