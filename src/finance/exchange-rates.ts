import { builtinCryptocurrencies } from '../models/cryptocurrency';
import { builtinCurrencies } from '../models/currency';
import fiatRateCatalog from '../../metadata/rates-fiat-currencies.json';
import cryptoRateCatalog from '../../metadata/rates-cryptocurrencies.json';
import { decodeExchangeRateEntries, exchangeRateMap } from './customExchangeRates';
import { validateUpdatedAtUtc } from './updatedAtUtc';

function validateRates(entries: unknown, expectedCodes: readonly string[], label: string): Readonly<Record<string, string>> {
  const decoded = decodeExchangeRateEntries(entries, label, (code) => expectedCodes.includes(code));
  const codes = new Set(decoded.map((entry) => entry.code));
  if (decoded.length !== expectedCodes.length || expectedCodes.some((code) => !codes.has(code))) {
    throw new Error(`${label} rates must contain exactly the built-in currency codes.`);
  }
  return exchangeRateMap(decoded);
}

const fiatRateCodes = builtinCurrencies.filter((code) => code !== 'USD');

/** Offline snapshot, quoted as currency units per 100 USD.
 * Source: https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@2026-12-20/v1/currencies/usd.json
 * Refresh with scripts/fetch-exchange-rates.mjs; do not edit the rate maps manually.
 */
export const fiatRatesUpdatedAtUtc = validateUpdatedAtUtc(fiatRateCatalog.updatedAtUtc);
export const cryptoRatesUpdatedAtUtc = validateUpdatedAtUtc(cryptoRateCatalog.updatedAtUtc);

if (fiatRatesUpdatedAtUtc !== cryptoRatesUpdatedAtUtc) {
  throw new Error('Bundled exchange rate catalogs must have the same update timestamp.');
}

export const exchangeRateUpdatedAtUtc = fiatRatesUpdatedAtUtc;
export const exchangeRateDate = exchangeRateUpdatedAtUtc.slice(0, 10);
export const exchangeRateBaseUSD = 100n;

// USD is the fixed base and is omitted from the published fiat map.
export const fiatRates: Readonly<Record<string, string>> = {
  USD: exchangeRateBaseUSD.toString(),
  ...validateRates(fiatRateCatalog.fiatCurrenciesRates, fiatRateCodes, 'fiat'),
};
export const cryptoRates: Readonly<Record<string, string>> = validateRates(cryptoRateCatalog.cryptocurrenciesRates, builtinCryptocurrencies, 'cryptocurrency');
export const exchangeRates: Readonly<Record<string, string>> = { ...fiatRates, ...cryptoRates };
