import { indexCatalogEntries } from '../models/catalogEntries';
import { builtinCryptocurrencies } from '../models/cryptocurrency';
import { builtinCurrencies } from '../models/currency';
import fiatRateCatalog from '../../metadata/rates-fiat-currencies.json';
import cryptoRateCatalog from '../../metadata/rates-cryptocurrencies.json';
import { validExchangeRate } from './customExchangeRates';

interface RateRecord {
  code: string;
  rate: string;
}

interface RateCatalog {
  updatedAtUtc: string;
  rates: readonly RateRecord[];
}

function validateUpdatedAtUtc(value: unknown): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(value)) {
    throw new Error('Invalid exchange rate update timestamp.');
  }

  const [year, month, day, hour, minute, second] = value.split(/[- :]/).map(Number);
  const timestamp = new Date(Date.UTC(year, month - 1, day, hour, minute, second));
  if (timestamp.toISOString().slice(0, 19).replace('T', ' ') !== value) {
    throw new Error('Invalid exchange rate update timestamp.');
  }

  return value;
}

function indexRates(catalog: RateCatalog, expectedCodes: readonly string[], label: string): Readonly<Record<string, string>> {
  const indexed = indexCatalogEntries(catalog.rates, 'code');
  if (Object.keys(indexed).length !== expectedCodes.length || expectedCodes.some((code) => !Object.hasOwn(indexed, code))) {
    throw new Error(`${label} rates must contain exactly the built-in currency codes.`);
  }

  for (const item of Object.values(indexed)) {
    if (!validExchangeRate(item.rate)) {
      throw new Error(`Invalid ${label} rate for ${item.code}.`);
    }
  }

  return Object.fromEntries(Object.entries(indexed).map(([code, item]) => [code, item.rate]));
}

/** Offline snapshot, quoted as currency units per 100 USD.
 * Source: https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@2026-12-20/v1/currencies/usd.json
 * To refresh, use a dated currency-api USD snapshot, multiply quotes by 100,
 * and update the effective date and UTC timestamp in both catalogs.
 */
export const fiatRatesUpdatedAtUtc = validateUpdatedAtUtc(fiatRateCatalog.updatedAtUtc);
export const cryptoRatesUpdatedAtUtc = validateUpdatedAtUtc(cryptoRateCatalog.updatedAtUtc);

if (fiatRatesUpdatedAtUtc !== cryptoRatesUpdatedAtUtc) {
  throw new Error('Bundled exchange rate catalogs must have the same update timestamp.');
}

export const exchangeRateUpdatedAtUtc = fiatRatesUpdatedAtUtc;
export const exchangeRateDate = exchangeRateUpdatedAtUtc.slice(0, 10);
export const exchangeRateBaseUSD = 100n;
export const fiatRates = indexRates(fiatRateCatalog, builtinCurrencies, 'fiat');
export const cryptoRates = indexRates(cryptoRateCatalog, builtinCryptocurrencies, 'cryptocurrency');

if (fiatRates.USD !== exchangeRateBaseUSD.toString()) {
  throw new Error('USD must be the fixed exchange rate base.');
}

export const exchangeRates: Readonly<Record<string, string>> = { ...fiatRates, ...cryptoRates };
