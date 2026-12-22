import { expect, it } from 'vitest';

import { isCurrencyAvailable } from './currencyAvailability';
import { effectiveExchangeRates } from './effectiveExchangeRates';

const fiat = { code: 'LOCAL', displayName: { en: 'Local currency' }, minorUnit: 2 };
const coin = { code: 'TOKEN', displayName: { en: 'Token' }, decimals: 6 };

it('requires both a definition and a positive rate for fiat and cryptocurrencies', () => {
  for (const code of ['LOCAL', 'TOKEN']) {
    expect(isCurrencyAvailable(code, { [code]: '25' })).toBe(false);
    expect(isCurrencyAvailable(code, {}, [fiat], [coin])).toBe(false);
    expect(isCurrencyAvailable(code, { [code]: '25' }, [fiat], [coin])).toBe(true);

    for (const rate of ['0', '-1', '1e2', 'NaN']) {
      expect(isCurrencyAvailable(code, { [code]: rate }, [fiat], [coin])).toBe(false);
    }
  }

  expect(isCurrencyAvailable('EUR', {})).toBe(false);
  expect(isCurrencyAvailable('BTC', { BTC: '1' })).toBe(true);
  expect(isCurrencyAvailable('USD', {})).toBe(true);
});

it('uses custom rate overrides, online rates and definition rates consistently', () => {
  const rates = effectiveExchangeRates(
    { fiatCurrencies: [{ ...fiat, rate: '25' }], cryptocurrencies: [{ ...coin, rate: '30' }], exchangeRates: { TOKEN: '40' } },
    { EUR: '80', TOKEN: '20', USD: '1' }
  );

  expect(rates).toMatchObject({ USD: '100', EUR: '80', LOCAL: '25', TOKEN: '40' });
  expect(isCurrencyAvailable('LOCAL', rates, [fiat], [coin])).toBe(true);
  expect(isCurrencyAvailable('TOKEN', rates, [fiat], [coin])).toBe(true);
});
