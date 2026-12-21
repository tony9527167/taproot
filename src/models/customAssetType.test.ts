import { expect, it } from 'vitest';

import { decodeVaultDocument, encodeVaultPayload } from '@/storage/vaultCodec';
import { createPlainVault, savePlainVault } from '@/storage/vaultEnvelope';
import type { Asset } from './asset';
import { assetTypeName, defaultAssetUnit } from './assetMetadata';
import type { CustomAssetType } from './customAssetType';
import { assertUnusedAssetTypes } from './customAssetType';

const type: CustomAssetType = {
  id: 'LOAN',
  group: 'other',
  displayName: 'Private loan',
  description: 'Loan to friends',
  unit: 'percent',
};
const asset: Asset = {
  id: '11111111-1111-4111-8111-111111111111',
  type: type.id,
  currency: 'USD',
  currencyScale: 2,
  value: 10000n,
  quantity: 1n,
  quantityScale: 0,
  unitType: 'percent',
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
  expect(defaultAssetUnit(type.id, [renamed])).toBe('percent');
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
    [{ ...type, id: 'cash' }],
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

it('reads previous field names and returns the current asset type model', () => {
  const document = decodeVaultDocument(
    JSON.stringify({
      version: 2,
      assets: [],
      metadata: {
        assetTypes: [
          { id: 'LOAN', displayName: 'Loan', displayGroupRawValue: 'market', displayDescription: 'Existing description', defaultUnitType: 'percent' },
        ],
        institutions: [],
        unitTypes: [{ id: 'BARREL', displayName: 'Barrel', displayDescription: 'Existing unit', displayGroupRawValue: 'tangible' }],
        cryptocurrencies: [],
        exchangeRates: {},
      },
    })
  );

  expect(document.customAssetTypes).toEqual([{ id: 'LOAN', displayName: 'Loan', group: 'market', description: 'Existing description', unit: 'percent' }]);
  expect(document.catalogs.unitTypes).toEqual([{ id: 'BARREL', displayName: 'Barrel', description: 'Existing unit', group: 'tangible' }]);
});
