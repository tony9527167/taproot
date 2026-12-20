import { decodeCustomCurrencies, type CustomFiatCurrencyDefinition } from './customCurrency';
import { fiatCurrencyCatalog } from './fiatCurrencyCatalog';
import { cryptocurrencyCatalog } from './cryptocurrencyCatalog';

export type CustomFiatCurrency = CustomFiatCurrencyDefinition;

export function decodeFiatCurrencies(value: unknown): CustomFiatCurrency[] {
  return decodeCustomCurrencies(
    value,
    { singular: 'fiat currency', plural: 'fiat currencies' },
    (symbol) => {
      return Object.hasOwn(fiatCurrencyCatalog, symbol) || Object.hasOwn(cryptocurrencyCatalog, symbol);
    },
    'minorUnit'
  );
}

export function fiatCurrencyRates(custom: readonly CustomFiatCurrency[] = []): Record<string, string> {
  return Object.fromEntries(custom.flatMap((item) => (item.rate ? [[item.code, item.rate]] : [])));
}
