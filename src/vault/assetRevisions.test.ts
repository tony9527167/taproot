import { expect, it } from 'vitest';

import type { Asset } from '@/models/asset';
import { updateAssetRevisions } from './assetRevisions';

const asset: Asset = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  type: 'CASH',
  currency: 'USD',
  value: 100n,
  currencyScale: 2,
  quantity: 1n,
  quantityScale: 0,
  unitType: 'UNIT',
  symbol: '',
  note: '',
  modifiedAtUnixMs: 10,
};

it('preserves unchanged timestamps and updates actual edits even in the same millisecond', () => {
  expect(updateAssetRevisions([{ ...asset }], [asset], 20)).toEqual([asset]);
  expect(updateAssetRevisions([{ ...asset, note: 'Changed' }], [asset], 10)).toEqual([{ ...asset, note: 'Changed', modifiedAtUnixMs: 11 }]);
  expect(updateAssetRevisions([asset], [], 20)).toEqual([{ ...asset, modifiedAtUnixMs: 20 }]);
  expect(asset.modifiedAtUnixMs).toBe(10);
});

it('keeps legacy assets without invented timestamps until edited', () => {
  const legacy = { ...asset };
  delete legacy.modifiedAtUnixMs;

  expect(updateAssetRevisions([legacy], [legacy], 20)[0].modifiedAtUnixMs).toBeUndefined();
  expect(updateAssetRevisions([{ ...legacy, note: 'Changed' }], [legacy], 20)[0].modifiedAtUnixMs).toBe(20);
});
