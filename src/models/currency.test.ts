import { describe, expect, it } from 'vitest';

import fiatCurrencies from '../../metadata/fiat-currencies.json';
import { builtinCurrencies, defaultCurrencyScale, fiatCurrencyName, matchesCurrencySearch } from './currency';
import { decodeFiatCurrencies } from './fiatCurrency';
import { fiatCurrencyCatalog, validateCurrencyCatalog } from './fiatCurrencyCatalog';

describe('currency catalog', () => {
  it('covers every supported currency and uses the catalog minor units', () => {
    expect(builtinCurrencies).toEqual(fiatCurrencies.map((currency) => currency.code));
    expect(defaultCurrencyScale('USD')).toBe(2);
    expect(defaultCurrencyScale('JPY')).toBe(0);
    expect(defaultCurrencyScale('KRW')).toBe(0);
    expect(defaultCurrencyScale('KWD')).toBe(3);
    expect(defaultCurrencyScale('CNH')).toBe(2);
  });

  it('searches currency codes and display names across supported languages', () => {
    expect(matchesCurrencySearch('JPY', 'japanese', '日元')).toBe(true);
    expect(matchesCurrencySearch('JPY', '日元', 'Japanese Yen')).toBe(true);
    expect(matchesCurrencySearch('HKD', '港幣', 'Hong Kong Dollar')).toBe(true);
    expect(matchesCurrencySearch('JPY', '日圓', 'Japanese yen')).toBe(true);
    expect(matchesCurrencySearch('EUR', ' eUr ')).toBe(true);
    expect(matchesCurrencySearch('USD', 'japanese')).toBe(false);
    expect(matchesCurrencySearch('_:EXAMPLE', 'example')).toBe(true);
  });

  it('uses the precision field for each custom currency kind', () => {
    const fiat = { code: '_:FIAT' as const, displayName: { en: 'Example Fiat' }, minorUnit: 2 };
    const coin = { code: '_:COIN' as const, displayName: { en: 'Example Coin' }, decimals: 6 };

    expect(defaultCurrencyScale(fiat.code, [fiat, coin])).toBe(2);
    expect(defaultCurrencyScale(coin.code, [fiat, coin])).toBe(6);
    expect(defaultCurrencyScale('_:UNKNOWN', [fiat, coin])).toBe(9);
    expect(fiatCurrencyName(fiat.code, 'zh-CN', [fiat])).toBe('Example Fiat');
    expect(fiatCurrencyName(fiat.code, 'zh-CN', [{ ...fiat, displayName: { en: 'Example Fiat', 'zh-CN': '示例法币' } }])).toBe('示例法币');
    expect(fiatCurrencyName(fiat.code, 'zh-TW', [{ ...fiat, displayName: { en: 'Example Fiat', 'zh-CN': '示例法币' } }])).toBe('Example Fiat');
  });
});

it('rejects invalid currency codes, precision or names', () => {
  expect(() => validateCurrencyCatalog(fiatCurrencyCatalog)).not.toThrow();
  expect(() => validateCurrencyCatalog({})).toThrow('currency catalog object');
  expect(() => validateCurrencyCatalog({ bad: fiatCurrencyCatalog.USD })).toThrow('currency metadata');
  expect(() => validateCurrencyCatalog({ USD: null })).toThrow('currency metadata');

  const { USD, ...remaining } = fiatCurrencyCatalog;
  expect(() => validateCurrencyCatalog(remaining)).not.toThrow();

  for (const minorUnit of [-1, 10, 1.5, '2']) {
    expect(() => validateCurrencyCatalog({ ...fiatCurrencyCatalog, USD: { ...USD, minorUnit } })).toThrow('precision');
  }

  for (const displayName of [[], 'Dollar', { ...USD.displayName, en: ' ' }, { ...USD.displayName, 'zh-TW': null }, { ...USD.displayName, 'zh-CN': 1 }, null]) {
    expect(() => validateCurrencyCatalog({ ...fiatCurrencyCatalog, USD: { ...USD, displayName } })).toThrow();
  }
});

it('decodes custom fiat metadata with defaults and optional translations', () => {
  expect(decodeFiatCurrencies([{ code: '_:FIAT', displayName: { en: 'Example Fiat' } }])).toEqual([
    { code: '_:FIAT', displayName: { en: 'Example Fiat' }, minorUnit: 2 },
  ]);
  expect(decodeFiatCurrencies([{ code: '_:FIAT', displayName: { en: 'Example Fiat', 'zh-CN': '示例法币' }, minorUnit: 3 }])).toEqual([
    { code: '_:FIAT', displayName: { en: 'Example Fiat', 'zh-CN': '示例法币' }, minorUnit: 3 },
  ]);

  for (const invalid of [
    { code: '_:FIAT', name: 'Example Fiat' },
    { code: '_:FIAT', displayName: { en: ' ' } },
    { code: '_:FIAT', displayName: { en: 'Example Fiat', 'zh-CN': 1 } },
    { code: '_:FIAT', displayName: { en: 'Example Fiat' }, minorUnit: 10 },
  ]) {
    expect(() => decodeFiatCurrencies([invalid])).toThrow();
  }
});
