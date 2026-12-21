import { expect, it } from 'vitest';

import type { Asset } from '@/models/asset';
import type { Snapshot } from '@/models/snapshot';
import { changedSinceSnapshot, dueSnapshot, snapshotComparison } from './automaticSnapshots';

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
  modifiedAtUnixMs: 1,
};
const at = new Date(2027, 0, 10).getTime();
const schedule = { interval: 'monthly', currency: 'USD', customRates: {} } as const;
const baseline: Snapshot = {
  at,
  total: '1.00',
  currency: 'USD',
  trigger: 'manual',
  comparison: snapshotComparison([asset], {}),
};

it('skips currency switches, repeated checks and new periods without changes', () => {
  expect(dueSnapshot({ ...schedule, currency: 'EUR', customRates: { EUR: '200' } }, [asset], [baseline], at + 1)).toBeNull();
  expect(dueSnapshot(schedule, [asset], [baseline], new Date(2027, 1, 10).getTime())).toBeNull();
  expect(changedSinceSnapshot(snapshotComparison([asset], {}), [baseline], at)).toBe(false);
});

it('detects count changes with an unchanged total, timestamp changes and USD value changes', () => {
  const zero = { ...asset, id: '550e8400-e29b-41d4-a716-446655440001', value: 0n };

  expect(changedSinceSnapshot(snapshotComparison([asset, zero], {}), [baseline], at)).toBe(true);
  expect(changedSinceSnapshot(snapshotComparison([{ ...asset, modifiedAtUnixMs: 2 }], {}), [baseline], at)).toBe(true);
  expect(changedSinceSnapshot(snapshotComparison([{ ...asset, value: 101n }], {}), [baseline], at)).toBe(true);
});

it('uses the latest snapshot regardless of currency and ignores ordering of assets', () => {
  const other = { ...asset, id: '550e8400-e29b-41d4-a716-446655440001' };
  const latest = { ...baseline, at: at + 1, currency: 'EUR', comparison: snapshotComparison([asset, other], {}) };

  expect(changedSinceSnapshot(snapshotComparison([other, asset], {}), [latest, baseline], at + 2)).toBe(false);
});

it('captures a first baseline, records removal of the last asset and waits for missing rates', () => {
  const nextPeriod = new Date(2027, 1, 10).getTime();

  expect(dueSnapshot(schedule, [asset], [], at)).toMatchObject({ comparison: baseline.comparison });
  expect(dueSnapshot(schedule, [], [baseline], nextPeriod)).toMatchObject({ comparison: { assetCount: 0, usdTotal: '0.000000000' } });
  expect(dueSnapshot(schedule, [], [], at)).toBeNull();
  expect(dueSnapshot(schedule, [{ ...asset, currency: '_:UNKNOWN' }], [], at)).toBeNull();
});

it('compares fixed precision USD totals including exchange rate changes and sub-cent values', () => {
  const foreign = { ...asset, currency: 'EUR' };
  const comparison = snapshotComparison([foreign], { EUR: '200' });
  const history = [{ ...baseline, comparison }];

  expect(comparison?.usdTotal).toBe('0.500000000');
  expect(changedSinceSnapshot(snapshotComparison([foreign], { EUR: '100' }), history, at)).toBe(true);
  expect(snapshotComparison([{ ...asset, value: 1n, currencyScale: 8 }], {})?.usdTotal).toBe('0.000000010');
});
