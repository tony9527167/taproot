import type { Snapshot } from '../models/snapshot';

function fixed(total: string): bigint {
  const [whole, fraction = ''] = total.split('.');
  return BigInt(whole + fraction.padEnd(9, '0'));
}

/** Frozen snapshot totals are decimal strings. Compare them before display rounding. */
export function snapshotChange(previous: Snapshot, current: Snapshot): { negative: boolean; amount: string; percent: string | null } {
  if (previous.currency !== current.currency) throw new Error('Cannot compare different snapshot currencies.');
  const before = fixed(previous.total);
  const delta = fixed(current.total) - before;
  const absolute = delta < 0n ? -delta : delta;
  const digits = absolute.toString().padStart(10, '0');
  const scale = Math.max(previous.total.split('.')[1]?.length ?? 0, current.total.split('.')[1]?.length ?? 0);
  const amount = digits.slice(0, -9) + (scale ? '.' + digits.slice(-9).slice(0, scale) : '');
  const percent = before === 0n ? null : (absolute * 10000n + before / 2n) / before;
  return {
    negative: delta < 0n,
    amount,
    percent: percent === null ? null : `${delta < 0n ? '-' : delta > 0n ? '+' : ''}${percent / 100n}.${(percent % 100n).toString().padStart(2, '0')}%`,
  };
}
