import { expect, it } from 'vitest';
import fiatRateRecords from '../../metadata/rates-fiat-currencies.json';
import cryptoRateRecords from '../../metadata/rates-cryptocurrencies.json';
import { cryptoCatalog } from '../models/cryptoCatalog';
import { currencyCatalog } from '../models/currencyCatalog';
import { cryptoRates, exchangeRateBaseUSD, exchangeRateDate, exchangeRateUpdatedAtUtc, exchangeRates, fiatRates } from './exchange-rates';

it('loads bundled rates for every built-in fiat and cryptocurrency', () => {
  expect(Object.keys(fiatRates).sort()).toEqual(Object.keys(currencyCatalog).sort());
  expect(Object.keys(cryptoRates).sort()).toEqual(Object.keys(cryptoCatalog).sort());
  expect(Object.keys(exchangeRates)).toHaveLength(Object.keys(fiatRates).length + Object.keys(cryptoRates).length);
});

it('keeps positive decimal rate strings and the fixed USD base', () => {
  for (const record of [...fiatRateRecords.rates, ...cryptoRateRecords.rates]) {
    expect(record.rate).toMatch(/^\d+(?:\.\d+)?$/);
    expect(record.rate).toMatch(/[1-9]/);
  }

  expect(fiatRates.USD).toBe(exchangeRateBaseUSD.toString());
  expect(exchangeRates.BTC).toBe(cryptoRates.BTC);
  expect(exchangeRates.EUR).toBe(fiatRates.EUR);
});

it('exposes a valid shared UTC update timestamp and rate date', () => {
  expect(fiatRateRecords.updatedAtUtc).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
  expect(cryptoRateRecords.updatedAtUtc).toBe(fiatRateRecords.updatedAtUtc);
  expect(exchangeRateUpdatedAtUtc).toBe(fiatRateRecords.updatedAtUtc);
  expect(exchangeRateDate).toBe(fiatRateRecords.updatedAtUtc.slice(0, 10));
});
