import { expect, it } from 'vitest';
import { mergeVaultDocuments } from './mergeImport';
import type { Asset } from '../models/asset';

const asset: Asset = {
  id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
  type: 'cash',
  currency: 'USD',
  currencyScale: 2,
  value: 100n,
  quantity: 1n,
  quantityScale: 0,
  unitType: 'unit',
  symbol: '',
  note: 'Current',
};
const empty = { customInstitutions: [], catalogs: {}, assets: [], customAssetTypes: [], snapshots: [] };

it('updates matching UUIDs regardless of casing and appends new assets without mutating inputs', () => {
  const incoming = { ...asset, id: asset.id.toUpperCase(), value: 9007199254740993n, note: 'Incoming' };
  const added = { ...asset, id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb' };
  const unrelated = { ...asset, id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' };
  const current = { ...empty, assets: [asset, unrelated] };

  const merged = mergeVaultDocuments(current, { ...empty, assets: [incoming, added] });

  expect(merged.assets).toEqual([incoming, unrelated, added]);
  expect(current.assets).toEqual([asset, unrelated]);
});

it('merges definitions and history by identity and applies renamed institution metadata consistently', () => {
  const institution = { id: 'custom:bank', regionCode: 'US', displayName: 'Old bank' };
  const renamed = { ...institution, displayName: 'New bank' };
  const unit = { id: 'custom:crate' as const, displayName: 'Crate', displayDescription: '', displayGroupRawValue: 'tangible' as const };
  const snapshot = { at: 1700000000000, currency: 'USD' as const, total: '1.00' };
  const current = { ...empty, assets: [{ ...asset, institution }], customInstitutions: [institution], snapshots: [snapshot], catalogs: { unitTypes: [unit] } };
  const incoming = { ...empty, customInstitutions: [renamed], snapshots: [{ ...snapshot, total: '2.00' }] };

  const merged = mergeVaultDocuments(current, incoming);

  expect(merged.assets[0].institution).toEqual(renamed);
  expect(merged.catalogs?.unitTypes).toEqual([unit]);
  expect(merged.snapshots).toEqual(incoming.snapshots);
  expect(mergeVaultDocuments(merged, incoming)).toEqual(merged);
});

it('merges manual rates with incoming conflicts taking precedence', () => {
  const current = { ...empty, catalogs: { exchangeRates: { EUR: '85.12345678901234567890', JPY: '15000' } } };
  const incoming = { ...empty, catalogs: { exchangeRates: { EUR: '90.12345678901234567890' } } };

  expect(mergeVaultDocuments(current, incoming).catalogs?.exchangeRates).toEqual({ EUR: '90.12345678901234567890', JPY: '15000' });
});
