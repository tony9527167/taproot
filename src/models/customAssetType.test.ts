import { expect, it } from 'vitest';
import type { CustomAssetType } from './customAssetType';
import { assertUnusedAssetTypes } from './customAssetType';
import { decodeVaultDocument, encodeVaultPayload } from '../storage/vaultCodec';
import { createPlainVault, savePlainVault } from '../storage/vaultEnvelope';
import { assetTypeName, defaultAssetUnit } from './assetMetadata';
import type { Asset } from './asset';

const type: CustomAssetType = {
  id: 'custom:loan',
  displayGroupRawValue: 'other',
  displayName: 'Private loan',
  displayDescription: 'Loan to friends',
  defaultUnitType: 'percent',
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
    [{ ...type, id: 'custom:' }],
    [{ ...type, displayName: '  ' }],
    [{ ...type, displayGroupRawValue: 'unknown' }],
    [{ ...type, defaultUnitType: 'invalid' }],
    [type, { ...type, id: 'custom:LOAN' }],
  ].map((customAssetTypes) => ({ customAssetTypes }))
)('rejects malformed definitions and duplicate IDs', ({ customAssetTypes }) => {
  expect(() =>
    decodeVaultDocument(
      JSON.stringify({
        schemaVersion: 2,
        assets: [],
        metadata: { assetTypes: customAssetTypes, institutions: [], unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
      })
    )
  ).toThrow();
});
