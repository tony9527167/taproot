import { describe, expect, it } from 'vitest';

import type { Asset } from '@/models/asset';
import { decodeVaultDocument, decodeVaultPayload, encodeVaultPayload, isLegacyVersion, LegacyVaultVersionError } from './vaultCodec';

const asset: Asset = {
  id: '550e8400-e29b-41d4-a716-446655440000',
  type: 'CASH',
  value: 9007199254740993n,
  currency: 'USD',
  currencyScale: 2,
  quantity: 9223372036854775807n,
  quantityScale: 18,
  unitType: 'UNIT',
  symbol: '',
  note: 'blah blah',
};

function payload(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    version: 2,
    metadata: { assetTypes: [], institutions: [], unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
    assets: [{ ...asset, value: asset.value.toString(), quantity: asset.quantity.toString(), ...overrides }],
  });
}

describe('vault codec', () => {
  it.each(['VEHICLES', 'PRECIOUS_METALS_AND_JEWELRY', 'ELECTRONICS'] as const)('round trips %s holdings', (type) => {
    const holding = { ...asset, type };

    expect(decodeVaultPayload(encodeVaultPayload([holding]))).toEqual([holding]);
  });

  it('migrates legacy commodities without changing holding details', () => {
    const decoded = decodeVaultPayload(payload({ type: 'commodities' }));

    expect(decoded).toEqual([{ ...asset, type: 'PRECIOUS_METALS_AND_JEWELRY' }]);
    expect(JSON.parse(encodeVaultPayload(decoded)).assets[0].type).toBe('PRECIOUS_METALS_AND_JEWELRY');
  });

  it('round trips an empty vault', () => {
    expect(decodeVaultPayload(encodeVaultPayload([]))).toEqual([]);
  });

  it('preserves large integers, scales, Unicode and empty text exactly', () => {
    const unicodeAsset = { ...asset, note: 'Savings 💰' };
    const json = encodeVaultPayload([unicodeAsset]);
    expect(JSON.parse(json).assets[0].value).toBe('9007199254740993');
    expect(decodeVaultPayload(json)).toEqual([unicodeAsset]);
  });

  it('preserves zero and the maximum amount scale', () => {
    const zero = { ...asset, value: 0n, quantity: 0n, currencyScale: 9 };
    expect(decodeVaultPayload(encodeVaultPayload([zero]))).toEqual([zero]);
  });

  it('preserves custom identifiers and a market valuation timestamp', () => {
    const custom: Asset = { ...asset, type: 'REWARDS', currency: 'POINTS', unitType: 'TOLA' };
    const market: Asset = { ...asset, type: 'SECURITIES', valuationAtUnixMs: 1795392000000 };
    for (const value of [custom, market]) {
      expect(decodeVaultPayload(encodeVaultPayload([value]))).toEqual([value]);
    }
  });

  it.each(['{', 'null', '[]', '{}', '{"version":2,"assets":[]}', '{"version":1,"assets":{}}', '{"version":1,"assets":[null]}'])(
    'rejects an invalid payload: %s',
    (json) => expect(() => decodeVaultPayload(json)).toThrow()
  );

  describe.each(['value', 'quantity'])('%s', (field) => {
    it.each([1, null, '', '-1', '1.0', '1e3', '+1', '01', ' 1', '9223372036854775808', '9'.repeat(100)])('rejects an invalid integer: %s', (value) =>
      expect(() => decodeVaultPayload(payload({ [field]: value }))).toThrow(field)
    );
  });

  it.each([
    ['id', 'invalid'],
    ['type', 'unknown'],
    ['type', 'custom:LOAN'],
    ['currency', 'custom:POINTS'],
    ['unitType', 'custom:LOT'],
    ['institution', { id: 'custom:BANK', regionCode: 'US', displayName: 'Bank' }],
    ['type', '_: '],
    ['currency', 'usd'],
    ['currency', '_:'],
    ['unitType', 'unknown'],
    ['unitType', '_:\t'],
    ['currencyScale', 10],
    ['currencyScale', -1],
    ['quantityScale', 19],
    ['quantityScale', 0.5],
    ['quantityScale', '0'],
    ['symbol', null],
    ['note', 1],
    ['valuationAtUnixMs', null],
    ['valuationAtUnixMs', -1],
    ['valuationAtUnixMs', Number.MAX_SAFE_INTEGER + 1],
  ])('rejects invalid field %s = %s', (field, value) => {
    expect(() => decodeVaultPayload(payload({ [field]: value }))).toThrow(String(field));
  });

  it.each(Object.keys(asset))('rejects a missing required field: %s', (field) => {
    const parsed = JSON.parse(payload());
    delete parsed.assets[0][field];
    expect(() => decodeVaultPayload(JSON.stringify(parsed))).toThrow(field);
  });

  it('requires a timestamp for market assets', () => {
    expect(() => decodeVaultPayload(payload({ type: 'CRYPTO' }))).toThrow('valuationAtUnixMs');
  });

  it('rejects duplicate UUIDs regardless of casing on encode and decode', () => {
    const duplicate = { ...asset, id: asset.id.toUpperCase() };
    expect(() => encodeVaultPayload([asset, duplicate])).toThrow('duplicate');
    const parsed = JSON.parse(payload());
    parsed.assets.push({ ...parsed.assets[0], id: duplicate.id });
    expect(() => decodeVaultPayload(JSON.stringify(parsed))).toThrow('duplicate');
  });

  it('rejects invalid in-memory values without mutating input', () => {
    const invalid = Object.freeze({ ...asset, value: -1n });
    expect(() => encodeVaultPayload([invalid])).toThrow('value');
    expect(invalid.value).toBe(-1n);
    expect(() => encodeVaultPayload([{ ...asset, currencyScale: 10 }])).toThrow('currencyScale');
    expect(() => encodeVaultPayload([{ ...asset, type: '_:' }])).toThrow('type');
  });
});

it('rejects malformed institution metadata and duplicate custom identities', () => {
  const institution = { id: 'BANK', regionCode: 'US', displayName: 'Community bank' };

  expect(() => decodeVaultPayload(payload({ institution: { ...institution, regionCode: 'USA' } }))).toThrow('region');
  expect(() => decodeVaultPayload(payload({ accountName: 12 }))).toThrow('accountName');
  expect(() => encodeVaultPayload([asset], [], [], [institution, { ...institution, regionCode: 'us' }])).toThrow('duplicate');
});

it('stores all custom metadata in one required container', () => {
  const unit = { id: 'LOT' as const, displayName: 'Lot', description: '', group: 'MARKET' as const };
  const type = { id: 'BOND' as const, displayName: 'Bond', description: '', group: 'MARKET' as const, unit: unit.id };
  const institution = { id: 'BANK', regionCode: 'US', displayName: 'Bank', category: 'BANK' as const };
  const catalogs = {
    unitTypes: [unit],
    cryptocurrencies: [{ code: 'TEST' as const, displayName: { en: 'Test' }, decimals: 8 }],
    exchangeRates: { EUR: '85.12345678901234567890' },
  };

  const payload = JSON.parse(encodeVaultPayload([], [type], [], [institution], catalogs));

  expect(payload).toEqual({ version: 2, assets: [], snapshots: [], metadata: { assetTypes: [type], institutions: [institution], ...catalogs } });
});

it('preserves an optional snapshot capture rate', () => {
  const json = JSON.stringify({
    version: 2,
    assets: [],
    snapshots: [{ at: 1, currency: 'USD', total: '1.00', rate: '100', trigger: 'manual' }],
    metadata: { assetTypes: [], institutions: [], unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
  });

  expect(decodeVaultDocument(json).snapshots).toEqual([{ at: 1, currency: 'USD', total: '1.00', rate: '100', trigger: 'manual' }]);
});

it('rejects an invalid snapshot capture rate', () => {
  const json = JSON.stringify({
    version: 2,
    assets: [],
    snapshots: [{ at: 1, currency: 'USD', total: '1.00', rate: '0' }],
    metadata: { assetTypes: [], institutions: [], unitTypes: [], cryptocurrencies: [], exchangeRates: {} },
  });

  expect(() => decodeVaultDocument(json)).toThrow('Invalid snapshot rate.');
});

it.each(['assetTypes', 'institutions', 'unitTypes', 'cryptocurrencies', 'exchangeRates'])('rejects missing metadata collection %s', (field) => {
  const payload = JSON.parse(encodeVaultPayload([]));
  delete payload.metadata[field];

  expect(() => decodeVaultPayload(JSON.stringify(payload))).toThrow();
});

it('rejects the previous web payload schema for in-place loading', () => {
  const previous = { version: 1, assets: [], customAssetTypes: [], customInstitutions: [], catalogs: {} };

  expect(() => decodeVaultPayload(JSON.stringify(previous))).toThrow(LegacyVaultVersionError);
  expect(() => decodeVaultPayload(JSON.stringify(previous))).toThrow('unsupported vault payload version.');
});

it('treats only numeric v0 and v1 payloads as convertible legacy versions', () => {
  expect(isLegacyVersion(0)).toBe(true);
  expect(isLegacyVersion(1)).toBe(true);
  expect(isLegacyVersion(2)).toBe(false);
  expect(isLegacyVersion(3)).toBe(false);
  expect(isLegacyVersion('1')).toBe(false);
  expect(isLegacyVersion(1.5)).toBe(false);
  expect(isLegacyVersion(undefined)).toBe(false);
});

it('round trips new unit IDs with definitions and asset references', () => {
  const unit = { id: 'OIL_BARREL', displayName: 'Barrel', description: '', group: 'TANGIBLE' as const };
  const holding = { ...asset, unitType: unit.id };
  const decoded = decodeVaultDocument(encodeVaultPayload([holding], [], [], [], { unitTypes: [unit] }));

  expect(decoded.assets).toEqual([holding]);
  expect(decoded.catalogs.unitTypes).toEqual([unit]);
});

it('rejects former namespaced unit references', () => {
  expect(() => decodeVaultPayload(payload({ unitType: '_:BARREL' }))).toThrow('unitType');
  expect(() => encodeVaultPayload([{ ...asset, unitType: '_:BARREL' }])).toThrow('unitType');
});

it('rejects former namespaced asset type references', () => {
  expect(() => decodeVaultPayload(payload({ type: '_:LOAN' }))).toThrow('type');
  expect(() => encodeVaultPayload([{ ...asset, type: '_:LOAN' }])).toThrow('type');
});

it('preserves snapshot comparisons and asset modification times through storage', () => {
  const holding = { ...asset, modifiedAtUnixMs: 1234 };
  const snapshot = { at: 1234, total: '1.00', currency: 'USD', comparison: { usdTotal: '1.000000000', assetCount: 1, assetRevisions: '[]' } };
  const restored = decodeVaultDocument(encodeVaultPayload([holding], [], [snapshot]));

  expect(restored.assets).toEqual([holding]);
  expect(restored.snapshots).toEqual([snapshot]);
});

it.each([-1, 1.5, '1234', null])('rejects invalid modification time %s', (modifiedAtUnixMs) => {
  expect(() => decodeVaultPayload(payload({ modifiedAtUnixMs }))).toThrow('modifiedAtUnixMs');
});

it.each([
  { usdTotal: 'bad', assetCount: 1, assetRevisions: '[]' },
  { usdTotal: '1.00', assetCount: -1, assetRevisions: '[]' },
  { usdTotal: '1.00', assetCount: 1, assetRevisions: null },
])('rejects malformed snapshot comparison %s', (comparison) => {
  const document = JSON.parse(encodeVaultPayload([]));
  document.snapshots = [{ at: 1234, total: '1.00', currency: 'USD', comparison }];

  expect(() => decodeVaultDocument(JSON.stringify(document))).toThrow('Invalid snapshot comparison.');
});
