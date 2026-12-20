import type { Asset } from '../models/asset';
import type { AssetCurrency } from '../models/assetCurrency';

/** Sum total asset values, aligning stored scales without rounding or multiplying quantity. */
export function formatAssetTotal(assets: readonly Asset[], minimumScale = 0): string {
  if (assets.some((asset) => asset.currency !== assets[0]?.currency)) {
    throw new Error('Cannot sum different currencies without conversion.');
  }

  const scale = assets.reduce((maximum, asset) => Math.max(maximum, asset.currencyScale), minimumScale);
  const total = assets.reduce((sum, asset) => sum + asset.value * 10n ** BigInt(scale - asset.currencyScale), 0n);

  // Aggregate totals may exceed the per-asset Int64 bound. Keep them as bigint.
  const digits = total.toString().padStart(scale + 1, '0');
  return scale === 0 ? digits : `${digits.slice(0, -scale)}.${digits.slice(-scale)}`;
}

export function groupAssetsByCurrency(assets: readonly Asset[]) {
  const groups = new Map<AssetCurrency, Asset[]>();
  for (const asset of assets) {
    const group = groups.get(asset.currency);
    if (group) {
      group.push(asset);
    } else {
      groups.set(asset.currency, [asset]);
    }
  }

  return [...groups]
    .sort(([left], [right]) => left.localeCompare(right, 'en'))
    .map(([currency, groupedAssets]) => ({
      currency,
      assets: groupedAssets,
      total: formatAssetTotal(groupedAssets),
    }));
}
