import { expect, it } from 'vitest';
import { decodeCryptocurrencies, cryptocurrencyName } from './cryptocurrency';
import { defaultCurrencyScale, matchesCurrencySearch } from './currency';
import { formatCurrencyTotal } from '../finance/currencyTotal';
import { encodeVaultPayload, decodeVaultPayload } from '../storage/vaultCodec';
import { hidesFiatDecimals } from '../fiatDecimals';
import type { Asset } from './asset';
import { cryptoCatalog, validateCryptoCatalog } from './cryptoCatalog';

it('validates built-in cryptocurrency metadata, precision and positive decimal rates', () => {
  expect(() => validateCryptoCatalog(cryptoCatalog)).not.toThrow();
  expect(cryptocurrencyName('USDT', 'en')).toBe('Tether USD');

  for (const catalog of [null, [], {}, { 'bad code': cryptoCatalog.BTC }, { BTC: null }]) {
    expect(() => validateCryptoCatalog(catalog)).toThrow();
  }

  for (const metadata of [
    { displayName: 'Bitcoin' },
    { displayName: { ...cryptoCatalog.BTC.displayName, en: ' ' } },
    { displayName: { ...cryptoCatalog.BTC.displayName, _: null } },
  ]) {
    expect(() => validateCryptoCatalog({ BTC: { ...cryptoCatalog.BTC, ...metadata } })).toThrow();
  }

  for (const minorUnit of [-1, 19, 1.5, '8']) {
    expect(() => validateCryptoCatalog({ BTC: { ...cryptoCatalog.BTC, minorUnit } })).toThrow('precision');
  }

  for (const rate of ['0', '0.000', '-1', '1e3', 'invalid', 1]) {
    expect(() => validateCryptoCatalog({ BTC: { ...cryptoCatalog.BTC, rate } })).toThrow('rate');
  }
});

it('resolves crypto aliases and bounded value precision without hiding crypto decimals', () => {
  expect(matchesCurrencySearch('BTC', '比特币')).toBe(true);
  expect(matchesCurrencySearch('BTC', '比特幣')).toBe(true);
  expect(matchesCurrencySearch('USDT', 'Tether')).toBe(true);
  expect(matchesCurrencySearch('ETH', 'ethereum')).toBe(true);
  expect(cryptocurrencyName('BTC', 'zh-CN')).toBe('比特币');
  expect(cryptocurrencyName('BTC', 'zh-TW')).toBe('比特幣');
  expect(cryptocurrencyName('USDC', 'zh-TW')).toBe('USD Coin');
  expect(defaultCurrencyScale('BTC')).toBe(8);
  expect(defaultCurrencyScale('ETH')).toBe(9);
  expect(defaultCurrencyScale('USDT')).toBe(6);
  expect(hidesFiatDecimals('BTC', false)).toBe(false);
});

it('stores crypto amounts exactly and converts using units per 100 USD', () => {
  const asset: Asset = {
    id: '11111111-1111-4111-8111-111111111111',
    type: 'cash',
    currency: 'BTC',
    value: 1n,
    currencyScale: 8,
    quantity: 1n,
    quantityScale: 0,
    unitType: 'unit',
    symbol: '',
    note: '',
  };

  expect(decodeVaultPayload(encodeVaultPayload([asset]))).toEqual([asset]);
  expect(formatCurrencyTotal([asset], { BTC: '0.000001' })).toBe('1.00');
  expect(formatCurrencyTotal([{ ...asset, currency: '_:TEST' }], {})).toBeNull();
});

it('rejects duplicate codes, invalid precision, invalid rates and built-in collisions', () => {
  const currency = { code: '_:TEST', name: 'Test currency', minorUnit: 8 };

  expect(decodeCryptocurrencies([currency])).toEqual([currency]);
  for (const invalid of [
    { ...currency, minorUnit: 10 },
    { ...currency, code: '_:BTC' },
    { ...currency, code: '_:BAD code' },
    { ...currency, rate: '0' },
  ]) {
    expect(() => decodeCryptocurrencies([invalid])).toThrow();
  }
  expect(() => decodeCryptocurrencies([currency, currency])).toThrow('duplicate');
});
