import type { Asset } from './models/asset';
import type { Snapshot } from './models/snapshot';
import { formatCurrencyTotal } from './finance/currencyTotal';
import { exchangeRates } from './finance/exchange-rates';

export const intervals = ['off', 'monthly', 'quarterly', 'halfYearly'] as const;
export type SnapshotInterval = (typeof intervals)[number];
export interface SnapshotSchedule {
  interval: SnapshotInterval;
  currency: Snapshot['currency'];
  customRates: Readonly<Record<string, string>>;
}

const key = 'taproot.snapshotInterval';

export function readSnapshotInterval(): SnapshotInterval {
  try {
    const value = localStorage.getItem(key);
    return intervals.find((interval) => interval === value) ?? 'off';
  } catch {
    return 'off';
  }
}

export function saveSnapshotInterval(interval: SnapshotInterval) {
  try {
    localStorage.setItem(key, interval);
  } catch {
    // The selected interval still applies to this session.
  }
}

const months = { monthly: 1, quarterly: 3, halfYearly: 6 };

// Manual snapshots also cover their local calendar period. Never backdate today's value.
export function dueSnapshot(
  { interval, currency, customRates }: SnapshotSchedule,
  assets: readonly Asset[],
  history: readonly Snapshot[],
  at: number
): Snapshot | null {
  if (interval === 'off' || !assets.length) return null;
  const now = new Date(at);
  const step = months[interval];
  const month = now.getMonth();
  const start = new Date(now.getFullYear(), month - (month % step), 1).getTime();
  if (history.some((item) => item.currency === currency && item.at >= start && item.at <= at)) return null;
  const total = formatCurrencyTotal(assets, { ...exchangeRates, ...customRates }, currency);
  return total === null ? null : { at, total, currency };
}
