import { metadataDisplayName } from './metadataDisplayName';
import { decodeCustomCurrencies, type CustomCryptocurrencyDefinition } from './customCurrency';
import { fiatCurrencyCatalog } from './fiatCurrencyCatalog';
import { cryptocurrencyCatalog } from './cryptocurrencyCatalog';
import type { AssetCurrency } from './assetCurrency';

export type CustomCryptocurrency = CustomCryptocurrencyDefinition;

export const builtinCryptocurrencies = Object.keys(cryptocurrencyCatalog) as (keyof typeof cryptocurrencyCatalog)[];

export function decodeCryptocurrencies(value: unknown): CustomCryptocurrency[] {
  return decodeCustomCurrencies(
    value,
    { singular: 'cryptocurrency', plural: 'cryptocurrencies' },
    (symbol) => {
      return Object.hasOwn(cryptocurrencyCatalog, symbol) || Object.hasOwn(fiatCurrencyCatalog, symbol);
    },
    'decimals'
  );
}

export function cryptocurrencyRates(custom: readonly CustomCryptocurrency[] = []): Record<string, string> {
  return Object.fromEntries(custom.flatMap((item) => (item.rate ? [[item.code, item.rate]] : [])));
}

export function cryptocurrencyName(code: AssetCurrency, language: string, custom: readonly CustomCryptocurrency[] = []): string | undefined {
  if (Object.hasOwn(cryptocurrencyCatalog, code)) {
    const item = cryptocurrencyCatalog[code as keyof typeof cryptocurrencyCatalog];
    return metadataDisplayName(item.displayName, language);
  }
  const item = custom.find((currency) => currency.code === code);
  return item ? metadataDisplayName(item.displayName, language) : undefined;
}
