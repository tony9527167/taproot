import { globalOptions } from '@/configs';
import { currencyAmount, formatCurrencyAmount, formatCurrencyTotal } from '@/finance/currencyTotal';
import { exchangeRates } from '@/finance/exchange-rates';
import type { Asset } from '@/models/asset';
import type { Snapshot, SnapshotTrigger } from '@/models/snapshot';

export const intervals = ['off', 'monthly', 'quarterly', 'halfYearly'] as const;
export type SnapshotInterval = (typeof intervals)[number];

// The global option is a boolean; a fresh install starts on the monthly cadence when enabled.
const defaultSnapshotInterval: SnapshotInterval = globalOptions.autoSnapshot ? 'monthly' : 'off';

export interface SnapshotSchedule {
  interval: SnapshotInterval;
  cycleStartDay?: SnapshotCycleDay;
  currency: Snapshot['currency'];
  customRates: Readonly<Record<string, string>>;
}

export type SnapshotCycleDay = number | 'last';
const dayKey = 'taproot.snapshotCycleDay';

export function readSnapshotCycleDay(): SnapshotCycleDay {
  try {
    const value = localStorage.getItem(dayKey);
    if (value === 'last') {
      return value;
    }
    const day = Number(value);
    return Number.isInteger(day) && day >= 1 && day <= 31 ? day : 1;
  } catch {
    return 1;
  }
}

export function saveSnapshotCycleDay(day: SnapshotCycleDay) {
  if (day !== 'last' && (!Number.isInteger(day) || day < 1 || day > 31)) {
    throw new Error('Invalid snapshot cycle day.');
  }
  try {
    localStorage.setItem(dayKey, String(day));
  } catch {
    /* Keep the session preference. */
  }
}

const key = 'taproot.snapshotInterval';

export function readSnapshotInterval(): SnapshotInterval {
  try {
    const value = localStorage.getItem(key);
    return intervals.find((interval) => interval === value) ?? defaultSnapshotInterval;
  } catch {
    return defaultSnapshotInterval;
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

// Snapshot cycles follow local calendar months and the configured start day.
// Clamp the requested day in short months and calculate the prior cycle when
// this month's boundary is still in the future.
export function snapshotPeriodStart(interval: Exclude<SnapshotInterval, 'off'>, at: number, day: SnapshotCycleDay = 1): number {
  const now = new Date(at);
  const month = now.getMonth() - (now.getMonth() % months[interval]);
  const boundary = (offset: number) => {
    const last = new Date(now.getFullYear(), month + offset + 1, 0).getDate();
    return new Date(now.getFullYear(), month + offset, day === 'last' ? last : Math.min(day, last)).getTime();
  };
  const start = boundary(0);
  return start > at ? boundary(-months[interval]) : start;
}

const USD_COMPARISON_SCALE = 9;

export function snapshotComparison(assets: readonly Asset[], rates: Readonly<Record<string, string>>): Snapshot['comparison'] {
  const amount = currencyAmount(assets, rates, 'USD');
  if (amount === null) {
    return undefined;
  }
  return {
    usdTotal: formatCurrencyAmount({ ...amount, scale: USD_COMPARISON_SCALE }),
    assetCount: assets.length,
    assetRevisions: JSON.stringify(
      assets.map((asset) => [asset.id, asset.modifiedAtUnixMs ?? 0]).sort(([left], [right]) => String(left).localeCompare(String(right)))
    ),
  };
}

export function changedSinceSnapshot(comparison: Snapshot['comparison'], history: readonly Snapshot[], at: number): boolean {
  const latest = history
    .filter((item) => item.at <= at)
    .reduce<Snapshot | undefined>((latest, item) => (!latest || item.at >= latest.at ? item : latest), undefined);
  return (
    comparison !== undefined &&
    (!latest?.comparison ||
      comparison.usdTotal !== latest.comparison.usdTotal ||
      comparison.assetCount !== latest.comparison.assetCount ||
      comparison.assetRevisions !== latest.comparison.assetRevisions)
  );
}

// Manual snapshots also cover their local calendar period. Never backdate today's value.
export function dueSnapshot(
  { interval, currency, customRates, cycleStartDay = 1 }: SnapshotSchedule,
  assets: readonly Asset[],
  history: readonly Snapshot[],
  at: number,
  trigger?: SnapshotTrigger
): Snapshot | null {
  if (interval === 'off' || (!assets.length && !history.length)) {
    return null;
  }
  const rates = { ...exchangeRates, ...customRates };
  const comparison = snapshotComparison(assets, rates);
  if (!changedSinceSnapshot(comparison, history, at)) {
    return null;
  }
  const start = snapshotPeriodStart(interval, at, cycleStartDay);
  if (history.some((item) => item.trigger !== 'assetsChanged' && item.currency === currency && item.at >= start && item.at <= at)) {
    return null;
  }
  const total = formatCurrencyTotal(assets, rates, currency);
  const rate = rates[currency];
  if (total === null || rate === undefined) {
    return null;
  }
  return { at, total, currency, rate, comparison, ...(trigger ? { trigger } : {}) };
}
