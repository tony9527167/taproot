import { expect, it } from 'vitest';
import fiatRateRecords from '../../metadata/rates-fiat-currencies.json';
import cryptoRateRecords from '../../metadata/rates-cryptocurrencies.json';
import { cryptocurrencyCatalog } from '../models/cryptocurrencyCatalog';
import { fiatCurrencyCatalog } from '../models/fiatCurrencyCatalog';
import { cryptoRates, exchangeRateBaseUSD, exchangeRateDate, exchangeRateUpdatedAtUtc, exchangeRates, fiatRates } from './exchange-rates';

it('loads bundled rates for every built-in fiat and cryptocurrency', () => {
  expect(Object.keys(fiatRates).sort()).toEqual(Object.keys(fiatCurrencyCatalog).sort());
  expect(Object.keys(cryptoRates).sort()).toEqual(Object.keys(cryptocurrencyCatalog).sort());
  expect(Object.keys(exchangeRates)).toHaveLength(Object.keys(fiatRates).length + Object.keys(cryptoRates).length);
});

it('keeps positive decimal rate strings and the fixed USD base', () => {
  const entries = [...fiatRateRecords.fiatCurrenciesRates, ...cryptoRateRecords.cryptocurrenciesRates];

  for (const { rate } of entries) {
    expect(rate).toMatch(/^\d+(?:\.\d+)?$/);
    expect(rate).toMatch(/[1-9]/);
  }
  expect(new Set(entries.map((entry) => entry.code)).size).toBe(entries.length);
  expect(fiatRateRecords.fiatCurrenciesRates.map((entry) => entry.code)).not.toContain('USD');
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
