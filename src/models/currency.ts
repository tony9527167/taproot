import type { AssetCurrency, BuiltinAssetCurrency } from './assetCurrency';
import { currencyCatalog } from './currencyCatalog';

export const builtinCurrencies = Object.keys(currencyCatalog) as BuiltinAssetCurrency[];

export function defaultCurrencyScale(currency: BuiltinAssetCurrency): number {
  return currencyCatalog[currency].scale;
}

// Catalog aliases include native names; include both UI languages even when the
// upstream catalog leaves a translation blank.
const searchNames = new Map(
  builtinCurrencies.map((code) => [
    code,
    [...currencyCatalog[code].names, ...['en', 'zh-CN'].map((locale) => new Intl.DisplayNames([locale], { type: 'currency' }).of(code) ?? '')],
  ])
);

export function currencySearchNames(currency: AssetCurrency): readonly string[] {
  return searchNames.get(currency as BuiltinAssetCurrency) ?? [];
}

export function matchesCurrencySearch(currency: AssetCurrency, query: string, localizedName = ''): boolean {
  const aliases = currencySearchNames(currency);
  const normalized = query.trim().toLowerCase();
  return [currency, localizedName, ...aliases].some((name) => name.toLowerCase().includes(normalized));
}
