import { expect, it } from 'vitest';
import { validateCustomRates, validExchangeRate } from './customExchangeRates';

it('preserves decimal precision and accepts custom currency rates', () => {
  const rates = { EUR: '85.12345678901234567890', 'custom:TEST': '0.000000000000000001' };

  expect(validateCustomRates(rates)).toEqual(rates);
});

it('rejects invalid rates, unknown currencies and fixed base changes', () => {
  for (const value of ['0', '0.00', '-1', '1e3', '.5', '1,000', 'NaN', '1'.repeat(101)]) {
    expect(validExchangeRate(value)).toBe(false);
    expect(() => validateCustomRates({ EUR: value })).toThrow();
  }

  expect(() => validateCustomRates({ USD: '101' })).toThrow();
  expect(() => validateCustomRates({ UNKNOWN: '1' })).toThrow();
  expect(() => validateCustomRates(null)).toThrow();
});
