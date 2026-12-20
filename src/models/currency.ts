import { metadataDisplayName, metadataDisplayNameValues } from './metadataDisplayName';
import { cryptocurrencyCatalog, type BuiltinCryptocurrency } from './cryptocurrencyCatalog';
import type { CustomFiatCurrency } from './fiatCurrency';
import type { CustomCryptocurrency } from './cryptocurrency';
import type { AssetCurrency, BuiltinAssetCurrency } from './assetCurrency';
import { fiatCurrencyCatalog } from './fiatCurrencyCatalog';

export const builtinCurrencies = Object.keys(fiatCurrencyCatalog) as BuiltinAssetCurrency[];

export function currencyDisplayName(currency: BuiltinAssetCurrency, language: string): string {
  return metadataDisplayName(fiatCurrencyCatalog[currency].displayName, language);
}

export function defaultCurrencyScale(currency: AssetCurrency, custom: readonly (CustomFiatCurrency | CustomCryptocurrency)[] = []): number {
  if (Object.hasOwn(fiatCurrencyCatalog, currency)) {
    return fiatCurrencyCatalog[currency as BuiltinAssetCurrency].minorUnit;
  }
  // Asset value precision is bounded by the vault schema; excess input is rejected.
  if (Object.hasOwn(cryptocurrencyCatalog, currency)) {
    return Math.min(9, cryptocurrencyCatalog[currency as BuiltinCryptocurrency].decimals);
  }
  const definition = custom.find((item) => item.code === currency);
  return definition ? ('minorUnit' in definition ? definition.minorUnit : definition.decimals) : 9;
}

export function fiatCurrencyName(code: AssetCurrency, language: string, custom: readonly CustomFiatCurrency[] = []): string | undefined {
  if (Object.hasOwn(fiatCurrencyCatalog, code)) {
    return currencyDisplayName(code as BuiltinAssetCurrency, language);
  }
  const item = custom.find((currency) => currency.code === code);
  return item ? metadataDisplayName(item.displayName, language) : undefined;
}

// Search uses only the catalog code and displayName values in every supported language.
const searchNames = new Map(builtinCurrencies.map((code) => [code, metadataDisplayNameValues(fiatCurrencyCatalog[code].displayName)]));

export function currencySearchNames(currency: AssetCurrency): readonly string[] {
  if (Object.hasOwn(cryptocurrencyCatalog, currency)) {
    const item = cryptocurrencyCatalog[currency as BuiltinCryptocurrency];
    return metadataDisplayNameValues(item.displayName);
  }
  return searchNames.get(currency as BuiltinAssetCurrency) ?? [];
}

export function matchesCurrencySearch(currency: AssetCurrency, query: string, localizedName = ''): boolean {
  const names = currencySearchNames(currency);
  const normalized = query.trim().toLowerCase();
  return [currency, localizedName, ...names].some((name) => name.toLowerCase().includes(normalized));
}
