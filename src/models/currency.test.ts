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
    // cspell:ignore renminbi
    expect(matchesCurrencySearch('CNY', 'renminbi', '人民币')).toBe(true);
    expect(matchesCurrencySearch('EUR', ' eUr ')).toBe(true);
    expect(matchesCurrencySearch('USD', 'japanese')).toBe(false);
    expect(matchesCurrencySearch('custom:example', 'example')).toBe(true);
  });
});
