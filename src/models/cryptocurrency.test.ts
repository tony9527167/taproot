import { expect, it } from 'vitest';
import { decodeCryptocurrencies, cryptocurrencyName } from './cryptocurrency';
import { defaultCurrencyScale, matchesCurrencySearch } from './currency';
import { formatCurrencyTotal } from '../finance/currencyTotal';
import { encodeVaultPayload, decodeVaultPayload } from '../storage/vaultCodec';
import { hidesFiatDecimals } from '../fiatDecimals';
import type { Asset } from './asset';

it('resolves crypto aliases and bounded value precision without hiding crypto decimals', () => {
  expect(matchesCurrencySearch('BTC', '比特币')).toBe(true);
  expect(matchesCurrencySearch('ETH', 'ethereum')).toBe(true);
  expect(cryptocurrencyName('BTC', 'zh-CN')).toBe('比特币');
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
  expect(formatCurrencyTotal([{ ...asset, currency: 'custom:TEST' }], {})).toBeNull();
});

it('rejects duplicate codes, invalid precision, invalid rates and built-in collisions', () => {
  const currency = { code: 'custom:TEST', name: 'Test currency', minorUnit: 8 };

  expect(decodeCryptocurrencies([currency])).toEqual([currency]);
  for (const invalid of [
    { ...currency, minorUnit: 10 },
    { ...currency, code: 'custom:BTC' },
    { ...currency, code: 'custom:bad code' },
    { ...currency, rate: '0' },
  ]) {
    expect(() => decodeCryptocurrencies([invalid])).toThrow();
  }
  expect(() => decodeCryptocurrencies([currency, currency])).toThrow('duplicate');
});
