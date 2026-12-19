import { currencyCatalog, validateCurrencyCatalog } from './currencyCatalog';
import { describe, expect, it } from 'vitest';
import { builtinCurrencies, defaultCurrencyScale, matchesCurrencySearch } from './currency';
import * as currencies from './assetCurrency';

describe('currency catalog', () => {
  it('covers every supported currency and uses the catalog minor units', () => {
    expect(builtinCurrencies).toEqual(Object.values(currencies));
    expect(defaultCurrencyScale('USD')).toBe(2);
    expect(defaultCurrencyScale('JPY')).toBe(0);
    expect(defaultCurrencyScale('KRW')).toBe(0);
    expect(defaultCurrencyScale('KWD')).toBe(3);
    expect(defaultCurrencyScale('CNH')).toBe(2);
  });

  it('searches English, Chinese and native aliases regardless of the display language', () => {
    expect(matchesCurrencySearch('JPY', 'japanese', '日元')).toBe(true);
    expect(matchesCurrencySearch('JPY', '日元', 'Japanese Yen')).toBe(true);
    expect(matchesCurrencySearch('HKD', '港幣', 'Hong Kong Dollar')).toBe(true);
    expect(matchesCurrencySearch('JPY', '日圓', 'Japanese yen')).toBe(true);
    // cspell:ignore renminbi
    expect(matchesCurrencySearch('CNY', 'renminbi', '人民币')).toBe(true);
    expect(matchesCurrencySearch('EUR', ' eUr ')).toBe(true);
    expect(matchesCurrencySearch('USD', 'japanese')).toBe(false);
    expect(matchesCurrencySearch('_:EXAMPLE', 'example')).toBe(true);
  });
});

it('rejects incomplete currency coverage and invalid precision or names', () => {
  expect(() => validateCurrencyCatalog(currencyCatalog)).not.toThrow();

  const { USD, ...remaining } = currencyCatalog;
  expect(() => validateCurrencyCatalog(remaining)).toThrow('built-in currency codes');
  expect(() => validateCurrencyCatalog({ ...remaining, BAD: USD })).toThrow('built-in currency codes');

  for (const scale of [-1, 10, 1.5, '2']) {
    expect(() => validateCurrencyCatalog({ ...currencyCatalog, USD: { ...USD, scale } })).toThrow('precision');
  }

  for (const displayName of [[], 'Dollar', { ...USD.displayName, en: ' ' }, { ...USD.displayName, 'zh-TW': null }, null]) {
    expect(() => validateCurrencyCatalog({ ...currencyCatalog, USD: { ...USD, displayName } })).toThrow();
  }
});
