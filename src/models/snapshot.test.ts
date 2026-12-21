import { expect, it } from 'vitest';

import { replaceSnapshotDate, snapshotDate, type Snapshot } from './snapshot';

it('uses the local calendar date across midnight', () => {
  expect(snapshotDate(new Date(2026, 10, 30, 23, 59).getTime())).toBe('2026-11-30');
  expect(snapshotDate(new Date(2026, 11, 1).getTime())).toBe('2026-12-01');
});

it('replaces the selected date and currency while preserving other history', () => {
  const original: Snapshot = { at: new Date(2026, 10, 30, 9).getTime(), currency: 'USD', total: '10.00' };
  const otherCurrency: Snapshot = { ...original, currency: 'EUR' };
  const otherDate: Snapshot = { ...original, at: new Date(2026, 11, 1).getTime() };
  const replacement: Snapshot = { ...original, at: new Date(2026, 10, 30).getTime(), total: '20.00', trigger: 'manual' };
  const history = [original, { ...original, at: original.at + 1 }, otherCurrency, otherDate];

  expect(replaceSnapshotDate(history, replacement)).toEqual([otherCurrency, otherDate, replacement]);
  expect(history).toHaveLength(4);
});
