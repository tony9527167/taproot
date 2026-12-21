import { afterEach, expect, it, vi } from 'vitest';

import { decodeAssetTypes } from './customAssetType';
import { decodeOnlineUnitTypes, decodeUnitTypes } from './customUnitType';
import { createUnitTypeIdentifier, isCustomUnitTypeIdentifier } from './unitTypeIdentifier';

const unit = { id: 'OIL_BARREL', displayName: 'Barrel', displayDescription: '', displayGroupRawValue: 'tangible' };

afterEach(() => {
  vi.restoreAllMocks();
});

it.each(['A', 'A0_', 'ABCDEFGHIJKLMNOP'])('accepts unit ID %s', (id) => {
  expect(isCustomUnitTypeIdentifier(id)).toBe(true);
});

it.each(['', '1BARREL', '_BARREL', 'Barrel', 'WITH-DASH', 'ABCDEFGHIJKLMNOPQ', 'UNIT', 'unit', '_:', '_:BARREL', null])('rejects unit ID %s', (id) => {
  expect(isCustomUnitTypeIdentifier(id)).toBe(false);
});

it('retries collisions ignoring case and produces a valid 16-character ID', () => {
  const random = vi.spyOn(globalThis.crypto, 'randomUUID');
  random.mockReturnValueOnce('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
  random.mockReturnValueOnce('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb');

  const id = createUnitTypeIdentifier([`u${'a'.repeat(12)}4aa`]);

  expect(random).toHaveBeenCalledTimes(2);
  expect(id).toHaveLength(16);
  expect(id).toMatch(/^[A-Z][A-Z0-9_]{0,15}$/);
});

it('decodes unit definitions and default references', () => {
  expect(decodeUnitTypes([unit])).toEqual([unit]);
  expect(decodeOnlineUnitTypes([{ id: unit.id, displayName: { en: 'Barrel' } }])[0].id).toBe(unit.id);

  const types = decodeAssetTypes([{ id: '_:OIL', displayName: 'Oil', displayDescription: '', displayGroupRawValue: 'tangible', defaultUnitType: unit.id }]);

  expect(types[0].defaultUnitType).toBe(unit.id);
});

it.each(['UNIT', 'unit', '1BARREL', 'ABCDEFGHIJKLMNOPQ', '_:BARREL'])('rejects invalid or built-in definitions %s from both sources', (id) => {
  expect(() => decodeUnitTypes([{ ...unit, id }])).toThrow();
  expect(() => decodeOnlineUnitTypes([{ id, displayName: { en: 'Barrel' } }])).toThrow();
});

it('rejects duplicate definitions', () => {
  expect(() => decodeUnitTypes([unit, unit])).toThrow();
  expect(() =>
    decodeOnlineUnitTypes([
      { id: unit.id, displayName: { en: 'Barrel' } },
      { id: unit.id, displayName: { en: 'Barrel' } },
    ])
  ).toThrow();
});

it('rejects former namespaced default unit references', () => {
  expect(() =>
    decodeAssetTypes([{ id: '_:OIL', displayName: 'Oil', displayDescription: '', displayGroupRawValue: 'tangible', defaultUnitType: '_:BARREL' }])
  ).toThrow('default asset unit');
});
