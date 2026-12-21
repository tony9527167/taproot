import { afterEach, expect, it, vi } from 'vitest';

import { createAssetTypeIdentifier, isCustomAssetTypeIdentifier } from './assetTypeIdentifier';
import { decodeAssetTypes, decodeOnlineAssetTypes } from './customAssetType';

const type = { id: 'PRIVATE_LOAN', displayName: 'Loan', displayDescription: '', displayGroupRawValue: 'other', defaultUnitType: 'unit' };

afterEach(() => {
  vi.restoreAllMocks();
});

it.each(['A', 'A0_', 'ABCDEFGHIJKLMNOP'])('accepts asset type ID %s', (id) => {
  expect(isCustomAssetTypeIdentifier(id)).toBe(true);
});

it.each(['', '1LOAN', '_LOAN', 'Loan', 'WITH-DASH', 'ABCDEFGHIJKLMNOPQ', 'CASH', 'cash', '_:LOAN', null])('rejects asset type ID %s', (id) => {
  expect(isCustomAssetTypeIdentifier(id)).toBe(false);
  expect(() => decodeAssetTypes([{ ...type, id }])).toThrow();
  expect(() => decodeOnlineAssetTypes([{ id, displayName: { en: 'Loan' } }])).toThrow();
});

it('retries collisions ignoring case and generates a valid 16-character ID', () => {
  const random = vi.spyOn(globalThis.crypto, 'randomUUID');
  random.mockReturnValueOnce('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
  random.mockReturnValueOnce('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');

  const id = createAssetTypeIdentifier([`a${'a'.repeat(12)}4aa`]);

  expect(random).toHaveBeenCalledTimes(2);
  expect(id).toHaveLength(16);
  expect(isCustomAssetTypeIdentifier(id)).toBe(true);
});

it('decodes custom and online definitions and rejects duplicates', () => {
  expect(decodeAssetTypes([type])).toEqual([type]);
  expect(decodeOnlineAssetTypes([{ id: type.id, displayName: { en: 'Loan' } }])[0].id).toBe(type.id);
  expect(() => decodeAssetTypes([type, type])).toThrow();
  expect(() =>
    decodeOnlineAssetTypes([
      { id: type.id, displayName: { en: 'Loan' } },
      { id: type.id, displayName: { en: 'Loan' } },
    ])
  ).toThrow();
});
