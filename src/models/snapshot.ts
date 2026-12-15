import type { BuiltinAssetCurrency } from './assetCurrency';

// Freeze the displayed decimal total so later exchange rate changes cannot rewrite history.
export interface Snapshot {
  at: number;
  currency: BuiltinAssetCurrency;
  total: string;
}
