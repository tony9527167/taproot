import { metadataDisplayName } from './metadataDisplayName';
import { cryptoCatalog, type BuiltinCryptocurrency } from './cryptoCatalog';
import type { CustomFiatCurrency } from './fiatCurrency';
import type { AssetCurrency, BuiltinAssetCurrency } from './assetCurrency';
import { currencyCatalog } from './currencyCatalog';

export const builtinCurrencies = Object.keys(currencyCatalog) as BuiltinAssetCurrency[];

export function currencyDisplayName(currency: BuiltinAssetCurrency, language: string): string {
  return metadataDisplayName(currencyCatalog[currency].displayName, language);
}

export function defaultCurrencyScale(currency: AssetCurrency, custom: readonly { code: string; minorUnit: number }[] = []): number {
  if (Object.hasOwn(currencyCatalog, currency)) {
    return currencyCatalog[currency as BuiltinAssetCurrency].scale;
  }
  // Asset value precision is bounded by the vault schema; excess input is rejected.
  if (Object.hasOwn(cryptoCatalog, currency)) {
    return Math.min(9, cryptoCatalog[currency as BuiltinCryptocurrency].minorUnit);
  }
  return custom.find((item) => item.code === currency)?.minorUnit ?? 9;
}

export function fiatCurrencyName(code: AssetCurrency, language: string, custom: readonly CustomFiatCurrency[] = []): string | undefined {
  if (Object.hasOwn(currencyCatalog, code)) {
    return currencyDisplayName(code as BuiltinAssetCurrency, language);
  }
  return custom.find((item) => item.code === code)?.name;
}

// Search uses only the catalog code and displayName values in every supported language.
const searchNames = new Map(builtinCurrencies.map((code) => [code, Object.values(currencyCatalog[code].displayName)]));

export function currencySearchNames(currency: AssetCurrency): readonly string[] {
  if (Object.hasOwn(cryptoCatalog, currency)) {
    const item = cryptoCatalog[currency as BuiltinCryptocurrency];
    return Object.values(item.displayName);
  }
  return searchNames.get(currency as BuiltinAssetCurrency) ?? [];
}

export function matchesCurrencySearch(currency: AssetCurrency, query: string, localizedName = ''): boolean {
  const names = currencySearchNames(currency);
  const normalized = query.trim().toLowerCase();
  return [currency, localizedName, ...names].some((name) => name.toLowerCase().includes(normalized));
}
