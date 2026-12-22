import { expect, it } from 'vitest';

import { decodeVaultDocument, encodeVaultPayload } from '@/storage/vaultCodec';
import { createPlainVault, savePlainVault } from '@/storage/vaultEnvelope';
import type { Asset } from './asset';
import { assetTypeName, defaultAssetUnit } from './assetMetadata';
import type { CustomAssetType } from './customAssetType';
import { assertUnusedAssetTypes } from './customAssetType';

const type: CustomAssetType = {
  id: 'LOAN',
  group: 'OTHER',
  displayName: 'Private loan',
  description: 'Loan to friends',
  unit: 'PERCENT',
};
const asset: Asset = {
  id: '11111111-1111-4111-8111-111111111111',
  type: type.id,
  currency: 'USD',
  currencyScale: 2,
  value: 10000n,
  quantity: 1n,
  quantityScale: 0,
  unitType: 'PERCENT',
  symbol: '',
  note: '',
};

it('preserves definitions on asset saves and resolves renamed labels by stable ID', () => {
  const renamed = { ...type, displayName: 'Family loan' };
  const envelope = savePlainVault(createPlainVault([asset], [renamed]), [asset]);

  expect(decodeVaultDocument(envelope.payload)).toEqual({
    assets: [asset],
    snapshots: [],
    customAssetTypes: [renamed],
    customInstitutions: [],
    catalogs: { unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
  });
  expect(assetTypeName(asset.type, 'en', [renamed])).toBe('Family loan');
  expect(defaultAssetUnit(type.id, [renamed])).toBe('PERCENT');
});

it('blocks deletion while referenced and allows renames and deletion after references are removed', () => {
  expect(() => assertUnusedAssetTypes([asset], [type], [])).toThrow();
  expect(() => assertUnusedAssetTypes([asset], [type], [{ ...type, displayName: 'Renamed' }])).not.toThrow();
  expect(() => assertUnusedAssetTypes([], [type], [])).not.toThrow();
});

it('preserves custom identifiers without metadata definitions', () => {
  expect(decodeVaultDocument(encodeVaultPayload([asset]))).toEqual({
    assets: [asset],
    snapshots: [],
    customAssetTypes: [],
    customInstitutions: [],
    catalogs: { unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
  });
  expect(assetTypeName(asset.type, 'en')).toBe(type.id);
});

it.each(
  [
    [{ ...type, id: 'CASH' }],
    [{ ...type, id: '_:' }],
    [{ ...type, displayName: '  ' }],
    [{ ...type, group: 'unknown' }],
    [{ ...type, unit: 'invalid' }],
    [type, { ...type, id: 'LOAN' }],
  ].map((customAssetTypes) => ({ customAssetTypes }))
)('rejects malformed definitions and duplicate IDs', ({ customAssetTypes }) => {
  expect(() =>
    decodeVaultDocument(
      JSON.stringify({
        version: 2,
        assets: [],
        metadata: { assetTypes: customAssetTypes, institutions: [], unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
      })
    )
  ).toThrow();
});

it('rejects previous metadata field names in v2', () => {
  expect(() =>
    decodeVaultDocument(
      JSON.stringify({
        version: 2,
        assets: [],
        metadata: {
          assetTypes: [
            { id: 'LOAN', displayName: 'Loan', displayGroupRawValue: 'MARKET', displayDescription: 'Existing description', defaultUnitType: 'PERCENT' },
          ],
          institutions: [],
          unitTypes: [{ id: 'BARREL', displayName: 'Barrel', displayDescription: 'Existing unit', displayGroupRawValue: 'TANGIBLE' }],
          cryptocurrencies: [],
          exchangeRates: {},
        },
      })
    )
  ).toThrow();
});
