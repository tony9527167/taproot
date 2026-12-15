import { cryptoCatalog } from '../models/cryptoCatalog';

/** Historical offline snapshot, quoted as currency units per 100 USD.
 * Source: https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@2026-04-30/v1/currencies/usd.json
 * Ported from Taproot iOS Sources/Models/ExchangeRates.swift.
 * To refresh, use a dated currency-api USD snapshot, multiply quotes by 100,
 * and update the effective date together with the decimal strings.
 */
export const exchangeRateDate = '2026-04-30';
export const exchangeRateBaseUSD = 100n;
export const exchangeRates: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Object.entries(cryptoCatalog).map(([code, item]) => [code, item.rate])),
  USD: '100',
  EUR: '85.700157',
  JPY: '16039.246301',
  GBP: '74.210509',
  CNY: '683.824867',
  HKD: '783.583792',
  AUD: '140.274103',
  CAD: '136.778908',
  CHF: '79.147952',
  SGD: '128.071944',
  NZD: '171.366035',
  KRW: '148524.957343',
  THB: '3278.017224',
  PHP: '6151.895987',
  INR: '9494.882758',
  IDR: '1737999.593181',
  SAR: '375.059369',
  AED: '367.249856',
  KWD: '30.799008',
  SEK: '931.521803',
  NOK: '931.971301',
  DKK: '640.398883',
  PLN: '364.986858',
  HUF: '31356.742417',
  CZK: '2090.100689',
  ILS: '297.244997',
  TRY: '4518.368458',
  ZAR: '1683.241591',
  BRL: '501.96999',
  MXN: '1755.024557',
  RUB: '7474.714511',
  MOP: '807.502192',
  TWD: '3166.078678',
  CNH: '684.177866',
};
