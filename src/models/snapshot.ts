import type { AssetCurrency } from './assetCurrency';

export const snapshotTriggers = ['appLaunch', 'appForeground', 'assetsChanged', 'netWorthViewAppeared', 'primaryCurrencyChanged', 'manual'] as const;
export type SnapshotTrigger = (typeof snapshotTriggers)[number];

// Freeze the displayed decimal total so later exchange rate changes cannot rewrite history.
export interface Snapshot {
  at: number;
  trigger?: SnapshotTrigger;
  currency: AssetCurrency;
  total: string;
  /** Currency units per 100 USD for `currency` at capture time. */
  rate?: string;
  comparison?: { usdTotal: string; assetCount: number; assetRevisions: string };
}

export function snapshotDate(at: number): string {
  const date = new Date(at);
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function replaceSnapshotDate(history: readonly Snapshot[], snapshot: Snapshot): Snapshot[] {
  const date = snapshotDate(snapshot.at);
  return [...history.filter((item) => item.currency !== snapshot.currency || snapshotDate(item.at) !== date), snapshot];
}
