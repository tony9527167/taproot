import { decodeCustomCurrencies, type CustomCurrencyDefinition } from './customCurrency';
import { currencyCatalog } from './currencyCatalog';
import { cryptoCatalog } from './cryptoCatalog';

export type CustomFiatCurrency = CustomCurrencyDefinition;

export function decodeFiatCurrencies(value: unknown): CustomFiatCurrency[] {
  return decodeCustomCurrencies(value, { singular: 'fiat currency', plural: 'fiat currencies' }, (symbol) => {
    return Object.hasOwn(currencyCatalog, symbol) || Object.hasOwn(cryptoCatalog, symbol);
  });
}

export function fiatCurrencyRates(custom: readonly CustomFiatCurrency[] = []): Record<string, string> {
  return Object.fromEntries(custom.flatMap((item) => (item.rate ? [[item.code, item.rate]] : [])));
}
