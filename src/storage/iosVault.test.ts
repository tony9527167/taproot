/// <reference types="node" />
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import { decodeCoreVault, encodeCoreVault, exportIosVault, importIosVault, inspectIosVault, parseCoreJson } from './iosVault';
import type { Asset } from '../models/asset';

const asset: Asset = {
  id: '11111111-1111-4111-8111-111111111111',
  type: 'securities',
  currency: 'USD',
  currencyScale: 9,
  value: 9007199254740993n,
  quantity: 1234567890123456789n,
  quantityScale: 18,
  unitType: 'share',
  symbol: 'TEST',
  valuationAtUnixMs: 1700000000123,
  note: 'Swift fixture',
  accountName: 'Joint savings',
  institution: { id: 'custom:community', regionCode: 'US', displayName: 'Community bank' },
};

it('imports a Swift CryptoKit fixture independently verified by the Swift core CLI', async () => {
  const bytes = new Uint8Array(await readFile(new URL('./fixtures/ios-vault.tdf', import.meta.url)));

  const document = await importIosVault(bytes, 'test-password');

  expect(document.assets).toEqual([asset]);
  await expect(importIosVault(bytes, 'wrong password')).rejects.toThrow();
});

it('round trips large integers, metadata and multi-currency history without loss', async () => {
  const document = {
    assets: [asset],
    customAssetTypes: [],
    customInstitutions: [asset.institution!],
    catalogs: {
      unitTypes: [],
      exchangeRates: {},
      cryptocurrencies: [{ code: 'custom:TEST' as const, name: 'Test currency', minorUnit: 8, rate: '0.123456789123456789' }],
    },
    snapshots: [{ at: 1700000000123, total: '123456789.123456789', currency: 'EUR' as const }],
  };

  const data = await exportIosVault(document, 'test-password');
  const decoded = await importIosVault(data, 'test-password');

  expect(decoded).toEqual(document);
  expect(encodeCoreVault(document)).toContain('"value":9007199254740993');
  expect(encodeCoreVault(document)).toContain('"quantity":1234567890123456789');

  data[data.length - 1] ^= 1;

  await expect(importIosVault(data, 'test-password')).rejects.toThrow();
});

it('rejects invalid containers and incompatible core units before export', async () => {
  const data = await exportIosVault({ customInstitutions: [], catalogs: {}, assets: [asset], customAssetTypes: [], snapshots: [] }, 'test-password');
  const bad = data.slice();
  new DataView(bad.buffer).setUint32(9, 1_000_001);

  expect(() => inspectIosVault(bad)).toThrow('parameters');
  expect(() => inspectIosVault(data.slice(0, 20))).toThrow();
  expect(() =>
    encodeCoreVault({ customInstitutions: [], catalogs: {}, assets: [{ ...asset, unitType: 'gram' }], customAssetTypes: [], snapshots: [] })
  ).toThrow('incompatible');
  await expect(exportIosVault({ customInstitutions: [], catalogs: {}, assets: [], customAssetTypes: [], snapshots: [] }, '')).rejects.toThrow('password');
});

it('parses JSON numeric tokens losslessly without changing digits inside strings', () => {
  expect(parseCoreJson('{"value":9223372036854775807,"note":"123 \\"456\\""}')).toEqual({ value: '9223372036854775807', note: '123 "456"' });
  expect(() => decodeCoreVault('{"version":2,"accounts":[]}')).toThrow('version');
});
