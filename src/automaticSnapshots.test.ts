// @vitest-environment happy-dom
import { afterEach, expect, it } from 'vitest';
import { readSnapshotCycleDay, saveSnapshotCycleDay, snapshotPeriodStart } from './automaticSnapshots';

afterEach(() => localStorage.clear());

it('clamps cycle start days in short months and uses the prior cycle before the boundary', () => {
  const february = new Date(2027, 1, 15).getTime();

  expect(snapshotPeriodStart('monthly', february, 31)).toBe(new Date(2027, 0, 31).getTime());
  expect(snapshotPeriodStart('monthly', new Date(2027, 1, 28, 12).getTime(), 31)).toBe(new Date(2027, 1, 28).getTime());
  expect(snapshotPeriodStart('monthly', new Date(2028, 1, 29, 12).getTime(), 'last')).toBe(new Date(2028, 1, 29).getTime());
  expect(snapshotPeriodStart('quarterly', new Date(2027, 0, 15).getTime(), 31)).toBe(new Date(2026, 9, 31).getTime());
});

it('persists valid cycle days and recovers from malformed preferences', () => {
  saveSnapshotCycleDay('last');

  expect(readSnapshotCycleDay()).toBe('last');

  saveSnapshotCycleDay(15);

  expect(readSnapshotCycleDay()).toBe(15);
  expect(() => saveSnapshotCycleDay(32)).toThrow();
  localStorage.setItem('taproot.snapshotCycleDay', 'bad');

  expect(readSnapshotCycleDay()).toBe(1);
});
