import { metadataDisplayName } from './metadataDisplayName';
import { decodeCustomCurrencies, type CustomCurrencyDefinition } from './customCurrency';
import { currencyCatalog } from './currencyCatalog';
import { cryptoCatalog } from './cryptoCatalog';
import type { AssetCurrency } from './assetCurrency';

export type CustomCryptocurrency = CustomCurrencyDefinition;

export const builtinCryptocurrencies = Object.keys(cryptoCatalog) as (keyof typeof cryptoCatalog)[];

export function decodeCryptocurrencies(value: unknown): CustomCryptocurrency[] {
  return decodeCustomCurrencies(value, { singular: 'cryptocurrency', plural: 'cryptocurrencies' }, (symbol) => {
    return Object.hasOwn(cryptoCatalog, symbol) || Object.hasOwn(currencyCatalog, symbol);
  });
}

export function cryptocurrencyRates(custom: readonly CustomCryptocurrency[] = []): Record<string, string> {
  return Object.fromEntries(custom.flatMap((item) => (item.rate ? [[item.code, item.rate]] : [])));
}

export function cryptocurrencyName(code: AssetCurrency, language: string, custom: readonly CustomCryptocurrency[] = []): string | undefined {
  if (Object.hasOwn(cryptoCatalog, code)) {
    const item = cryptoCatalog[code as keyof typeof cryptoCatalog];
    return metadataDisplayName(item.displayName, language);
  }
  return custom.find((item) => item.code === code)?.name;
}
