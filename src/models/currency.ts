import * as currencies from './assetCurrency';
import type { BuiltinAssetCurrency } from './assetCurrency';

export const builtinCurrencies: readonly BuiltinAssetCurrency[] = Object.values(currencies);

export function defaultCurrencyScale(currency: BuiltinAssetCurrency): number {
  return new Intl.NumberFormat('en', { style: 'currency', currency }).resolvedOptions().maximumFractionDigits ?? 2;
}
