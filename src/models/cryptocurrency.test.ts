import { expect, it } from 'vitest';
import { decodeCryptocurrencies, cryptocurrencyName } from './cryptocurrency';
import { defaultCurrencyScale, matchesCurrencySearch } from './currency';
import { formatCurrencyTotal } from '../finance/currencyTotal';
import { encodeVaultPayload, decodeVaultPayload } from '../storage/vaultCodec';
import { hidesFiatDecimals } from '../preferences/fiatDecimals';
import type { Asset } from './asset';
import { cryptocurrencyCatalog, validateCryptoCatalog } from './cryptocurrencyCatalog';

it('validates built-in cryptocurrency metadata and precision', () => {
  expect(() => validateCryptoCatalog(cryptocurrencyCatalog)).not.toThrow();
  expect(cryptocurrencyName('USDT', 'en')).toBe('Tether USD');

  for (const catalog of [null, [], {}, { 'bad code': cryptocurrencyCatalog.BTC }, { BTC: null }]) {
    expect(() => validateCryptoCatalog(catalog)).toThrow();
  }

  for (const metadata of [
    { displayName: 'Bitcoin' },
    { displayName: { ...cryptocurrencyCatalog.BTC.displayName, en: ' ' } },
    { displayName: { ...cryptocurrencyCatalog.BTC.displayName, 'zh-TW': null } },
  ]) {
    expect(() => validateCryptoCatalog({ BTC: { ...cryptocurrencyCatalog.BTC, ...metadata } })).toThrow();
  }
  expect(() => validateCryptoCatalog({ BTC: { ...cryptocurrencyCatalog.BTC, displayName: { en: 'Bitcoin' } } })).not.toThrow();
  expect(() => validateCryptoCatalog({ BTC: { ...cryptocurrencyCatalog.BTC, displayName: { en: 'Bitcoin', 'zh-CN': '比特币' } } })).not.toThrow();

  for (const decimals of [-1, 19, 1.5, '8']) {
    expect(() => validateCryptoCatalog({ BTC: { ...cryptocurrencyCatalog.BTC, decimals } })).toThrow('precision');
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

it('rejects duplicate codes, invalid precision, invalid rates, missing names and built-in collisions', () => {
  const currency = { code: '_:TEST' as const, displayName: { en: 'Test currency' }, decimals: 8 };

  expect(decodeCryptocurrencies([currency])).toEqual([currency]);
  expect(decodeCryptocurrencies([{ code: '_:TEST', displayName: { en: 'Test currency' } }])).toEqual([
    { code: '_:TEST', displayName: { en: 'Test currency' }, decimals: 8 },
  ]);
  expect(cryptocurrencyName('_:TEST', 'zh-CN', [{ ...currency, displayName: { en: 'Test currency', 'zh-CN': '测试币' } }])).toBe('测试币');
  expect(cryptocurrencyName('_:TEST', 'zh-TW', [currency])).toBe('Test currency');

  for (const invalid of [
    { code: '_:TEST', name: 'Test currency', decimals: 8 },
    { code: '_:TEST', displayName: { en: ' ' }, decimals: 8 },
    { code: '_:TEST', displayName: { en: 'Test currency', 'zh-TW': 1 }, decimals: 8 },
    { ...currency, decimals: 10 },
    { ...currency, code: '_:BTC' },
    { ...currency, code: '_:BAD code' },
    { ...currency, rate: '0' },
  ]) {
    expect(() => decodeCryptocurrencies([invalid])).toThrow();
  }
  expect(() => decodeCryptocurrencies([currency, currency])).toThrow('duplicate');
});
