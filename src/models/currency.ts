import { cryptoCatalog, type BuiltinCryptocurrency } from './cryptoCatalog';
import type { CustomCryptocurrency } from './cryptocurrency';
import type { AssetCurrency, BuiltinAssetCurrency } from './assetCurrency';
import { currencyCatalog } from './currencyCatalog';

export const builtinCurrencies = Object.keys(currencyCatalog) as BuiltinAssetCurrency[];

export function currencyDisplayName(currency: BuiltinAssetCurrency, names: Intl.DisplayNames): string {
  const localized = names.of(currency);

  return localized && localized !== currency ? localized : currencyCatalog[currency].names[0];
}

export function defaultCurrencyScale(currency: AssetCurrency, custom: readonly CustomCryptocurrency[] = []): number {
  if (Object.hasOwn(currencyCatalog, currency)) return currencyCatalog[currency as BuiltinAssetCurrency].scale;
  // Asset value precision is bounded by the vault schema; excess input is rejected.
  if (Object.hasOwn(cryptoCatalog, currency)) return Math.min(9, cryptoCatalog[currency as BuiltinCryptocurrency].minorUnit);
  return custom.find((item) => item.code === currency)?.minorUnit ?? 9;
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
  if (Object.hasOwn(cryptoCatalog, currency)) {
    const item = cryptoCatalog[currency as BuiltinCryptocurrency];
    return [item.name, item.chineseName, item.nativeName];
  }
  return searchNames.get(currency as BuiltinAssetCurrency) ?? [];
}

export function matchesCurrencySearch(currency: AssetCurrency, query: string, localizedName = ''): boolean {
  const aliases = currencySearchNames(currency);
  const normalized = query.trim().toLowerCase();
  return [currency, localizedName, ...aliases].some((name) => name.toLowerCase().includes(normalized));
}
