import { metadataDisplayName } from './metadataDisplayName';
import { isCustomIdentifier } from './customType';
import { currencyCatalog } from './currencyCatalog';
import { cryptoCatalog } from './cryptoCatalog';
import type { AssetCurrency } from './assetCurrency';

export interface CustomCryptocurrency {
  code: `_:${string}`;
  name: string;
  minorUnit: number;
  // Currency units per 100 USD; omitted rates leave converted totals unavailable.
  rate?: string;
}

export const builtinCryptocurrencies = Object.keys(cryptoCatalog) as (keyof typeof cryptoCatalog)[];

export function decodeCryptocurrencies(value: unknown): CustomCryptocurrency[] {
  if (!Array.isArray(value)) {
    throw new Error('Expected cryptocurrencies array.');
  }
  const seen = new Set<string>();
  return value.map((item): CustomCryptocurrency => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      throw new Error('Invalid cryptocurrency.');
    }
    const { code, name, minorUnit, rate } = item;
    if (!isCustomIdentifier(code) || seen.has(code) || Object.hasOwn(cryptoCatalog, code.slice(2)) || Object.hasOwn(currencyCatalog, code.slice(2))) {
      throw new Error('Invalid or duplicate cryptocurrency code.');
    }
    if (typeof name !== 'string' || !name.trim() || !Number.isInteger(minorUnit) || minorUnit < 0 || minorUnit > 9) {
      throw new Error('Invalid cryptocurrency metadata.');
    }
    if (rate !== undefined && (typeof rate !== 'string' || rate.length > 100 || !/^\d+(?:\.\d+)?$/.test(rate) || !/[1-9]/.test(rate))) {
      throw new Error('Invalid cryptocurrency rate.');
    }
    seen.add(code);
    return { code: code as CustomCryptocurrency['code'], name, minorUnit, ...(rate === undefined ? {} : { rate }) };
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
