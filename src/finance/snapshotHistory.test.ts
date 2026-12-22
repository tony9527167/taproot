import { expect, it } from 'vitest';

import { convertSnapshotTotal, snapshotChange } from './snapshotHistory';

const snapshot = { at: 1700000000000, total: '100.00', currency: 'USD' as const };

it('calculates signed changes and percentages from frozen decimal values', () => {
  expect(snapshotChange(snapshot, { ...snapshot, total: '125.00' })).toEqual({ negative: false, amount: '25.00', percent: '+25.00%' });
  expect(snapshotChange(snapshot, { ...snapshot, total: '75.00' })).toEqual({ negative: true, amount: '25.00', percent: '-25.00%' });
  expect(snapshotChange({ ...snapshot, total: '0.00' }, snapshot).percent).toBeNull();
});

it('preserves a one-unit change above the safe Number range and rejects mixed currencies', () => {
  const previous = { ...snapshot, total: '9007199254740993.123456789' };
  const current = { ...snapshot, total: '9007199254740993.123456790' };

  expect(snapshotChange(previous, current).amount).toBe('0.000000001');
  expect(() => snapshotChange(snapshot, { ...snapshot, currency: 'EUR' })).toThrow('currencies');
});

it('converts frozen totals with current rates without changing the original currency', () => {
  const rates = { CNY: '720', TWD: '3200' };

  expect(convertSnapshotTotal('100.00', 'USD', 'CNY', rates)).toBe('720');
  expect(convertSnapshotTotal('720.00', 'CNY', 'USD', rates)).toBe('100');
  expect(convertSnapshotTotal('3200.00', 'TWD', 'USD', rates)).toBe('100');
  expect(convertSnapshotTotal('12.34', 'USD', 'USD', rates)).toBe('12.34');
});

it('returns null when a conversion rate is missing', () => {
  expect(convertSnapshotTotal('100.00', 'EUR', 'USD', {})).toBeNull();
  expect(convertSnapshotTotal('100.00', 'USD', 'EUR', {})).toBeNull();
});
