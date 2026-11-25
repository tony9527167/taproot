import type { Asset } from '../models/asset';
import { AssetCurrencyUSD } from '../models/assetCurrency';

/** No conversion yet: never present a mixed-currency portfolio as a complete USD total. */
export function formatUsdTotal(assets: readonly Asset[]): string | null {
  if (assets.some((asset) => asset.currency !== AssetCurrencyUSD)) {
    return null;
  }

  const scale = assets.reduce((maximum, asset) => Math.max(maximum, asset.currencyScale), 2);
  const total = assets.reduce((sum, asset) => sum + asset.value * 10n ** BigInt(scale - asset.currencyScale), 0n);

  // Aggregate totals may exceed the per-asset Int64 bound. Keep them as bigint.
  const digits = total.toString().padStart(scale + 1, '0');
  return `${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}
