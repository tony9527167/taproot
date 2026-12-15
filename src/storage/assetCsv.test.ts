import { expect, it } from 'vitest';
import { assetCsvHeaders, exportAssetCsv, importAssetCsv, parseCsv } from './assetCsv';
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
  note: 'A "quoted", multiline\r\nnote',
  valuationAtUnixMs: 1700000000123,
  accountName: 'Joint savings',
  institution: { id: 'custom:bank', regionCode: 'US', displayName: 'Community, bank', category: 'bank' },
};

it('round trips iOS columns, large integer amounts, quotes, newlines and history', () => {
  const snapshots = [{ at: 1700000000123, total: '123456.123456789', currency: 'USD' as const, trigger: 'manual' as const }];

  const csv = exportAssetCsv([asset], snapshots);
  const document = importAssetCsv(csv);

  expect(csv.split('\r\n')[0]).toContain(assetCsvHeaders.join(','));
  expect(document.assets).toEqual([asset]);
  expect(document.snapshots).toEqual(snapshots);
});

it('accepts legacy iOS unit labels and BOM headers without rounding', () => {
  const csv = '\uFEFF' + exportAssetCsv([{ ...asset, unitType: 'custom:test' }]).replace('custom:test', 'Sq. Foot');

  expect(importAssetCsv(csv).assets[0]).toMatchObject({ unitType: 'sqFoot', quantity: asset.quantity, quantityScale: 18 });
});

it('rejects malformed or invalid rows rather than silently importing a partial file', () => {
  expect(() => parseCsv('a,b\n"unclosed')).toThrow('quote');
  expect(() => parseCsv('a,b\n"closed"oops,b')).toThrow('quoting');
  expect(() => importAssetCsv('a,b\n1,2')).toThrow('header');
  expect(() => importAssetCsv(exportAssetCsv([asset]).replace(String(asset.value), '-12'))).toThrow();
});

it('rejects exports the iOS importer would silently skip', () => {
  expect(() => exportAssetCsv([{ ...asset, quantity: 0n }])).toThrow('Incompatible');
  expect(() => exportAssetCsv([{ ...asset, valuationAtUnixMs: 0 }])).toThrow('Incompatible');
});
