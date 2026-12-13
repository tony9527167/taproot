import { formatAssetTotal } from './currencyGroups';
import type { Asset } from '../models/asset';
import { AssetCurrencyUSD } from '../models/assetCurrency';

/** No conversion yet: never present a mixed-currency portfolio as a complete USD total. */
export function formatUsdTotal(assets: readonly Asset[]): string | null {
  if (assets.some((asset) => asset.currency !== AssetCurrencyUSD)) {
    return null;
  }

  return formatAssetTotal(assets, 2);
}
