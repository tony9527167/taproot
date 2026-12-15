import type { BuiltinAssetCurrency } from './assetCurrency';

export const snapshotTriggers = ['appLaunch', 'appForeground', 'assetsChanged', 'netWorthViewAppeared', 'primaryCurrencyChanged', 'manual'] as const;
export type SnapshotTrigger = (typeof snapshotTriggers)[number];

// Freeze the displayed decimal total so later exchange rate changes cannot rewrite history.
export interface Snapshot {
  at: number;
  trigger?: SnapshotTrigger;
  currency: BuiltinAssetCurrency;
  total: string;
}
